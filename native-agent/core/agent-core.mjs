/**
 * SHOW OS TINYFISH · BY MUELLE — dependency-free safe orchestration core.
 * Storage is injected; no shell execution, network access, credential storage, or implicit approvals.
 */
export function createAgentRuntime({ actor, role = "operator", authorize = () => false, verifyApproval = () => false, clock = () => new Date().toISOString(), store = null } = {}) {
  if (!actor) throw new TypeError("actor is required");
  const tools = new Map();
  const active = new Map();
  const persistence = store || {
    listTasks: () => [], listAudit: () => [],
    saveTask: () => {}, appendAudit: () => {}
  };
  for (const method of ["listTasks", "listAudit", "saveTask", "appendAudit"]) {
    if (typeof persistence[method] !== "function") throw new TypeError("Invalid agent store: missing " + method);
  }
  const tasks = new Map(persistence.listTasks().map(task => [task.id, task]));
  const audit = persistence.listAudit();
  const idempotency = new Map();
  for (const task of tasks.values()) {
    if (task.idempotencyKey && !idempotency.has(task.idempotencyKey)) idempotency.set(task.idempotencyKey, task.id);
  }
  const persist = task => {
    const stored = structuredClone(task);
    if (tools.get(task.toolId)?.persistResult === false && stored.result !== null) {
      stored.result = null;
      stored.resultRedacted = true;
    }
    persistence.saveTask(stored);
  };
  const record = event => {
    const item = Object.freeze({ at: clock(), actor, ...event });
    audit.push(item);
    persistence.appendAudit(item);
  };
  function registerTool(tool) {
    if (!tool?.id || typeof tool.execute !== "function" || !Array.isArray(tool.permissions)) throw new TypeError("Invalid tool definition");
    if (!["low", "medium", "high", "critical"].includes(tool.risk ?? "low")) throw new TypeError("Invalid risk level");
    if (tools.has(tool.id)) throw new Error("Tool already registered: " + tool.id);
    tools.set(tool.id, Object.freeze({ risk: "low", ...tool }));
    return () => tools.delete(tool.id);
  }
  function createTask({ goal, toolId, input, permissions = [], idempotencyKey = null, maxAttempts = 3 }) {
    if (!goal || !toolId) throw new TypeError("goal and toolId are required");
    if (!Array.isArray(permissions)) throw new TypeError("permissions must be an array");
    if (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 5) throw new RangeError("maxAttempts must be an integer from 1 to 5");
    if (idempotencyKey !== null && (typeof idempotencyKey !== "string" || !idempotencyKey.trim() || idempotencyKey.length > 200)) {
      throw new TypeError("idempotencyKey must be a non-empty string up to 200 characters");
    }
    if (idempotencyKey && idempotency.has(idempotencyKey)) {
      const existing = tasks.get(idempotency.get(idempotencyKey));
      if (existing.toolId !== toolId || existing.goal !== goal) throw new Error("Idempotency key already belongs to a different task");
      return structuredClone(existing);
    }
    const id = "task_" + crypto.randomUUID();
    const task = {
      id, goal, toolId, input, permissions: [...permissions],
      idempotencyKey, attempts: 0, maxAttempts,
      status: "pending_approval", result: null, error: null,
      createdAt: clock(), updatedAt: clock()
    };
    tasks.set(id, task);
    if (idempotencyKey) idempotency.set(idempotencyKey, id);
    persist(task);
    record({ type: "task.created", taskId: id, toolId, status: task.status, idempotencyKey });
    return structuredClone(task);
  }
  async function approveAndRun(taskId, approval = {}, executionContext = {}) {
    const task = tasks.get(taskId);
    if (!task) throw new Error("Unknown task");
    if (task.status !== "pending_approval") throw new Error("Task is not awaiting approval");
    if (task.attempts >= task.maxAttempts) throw new Error("Task retry limit reached");
    const tool = tools.get(task.toolId);
    if (!tool) throw new Error("Tool is not registered");
    const required = new Set([...tool.permissions, ...task.permissions]);
    const missing = [...required].filter(p => !authorize(actor, role, p));
    if (missing.length) throw new Error("Missing permissions: " + missing.join(", "));
    if (tool.risk !== "low" && !verifyApproval(approval, structuredClone(task), tool)) throw new Error("Verified human approval required");
    const controller = new AbortController();
    active.set(taskId, controller);
    task.attempts += 1;
    task.status = "running";
    task.updatedAt = clock();
    persist(task);
    record({ type: "task.started", taskId, toolId: tool.id, risk: tool.risk, attempt: task.attempts });
    try {
      const result = await tool.execute(structuredClone(task.input), { ...executionContext, actor, role, taskId, attempt: task.attempts, signal: controller.signal });
      if (task.status === "cancelled") return structuredClone(task);
      task.result = result ?? null;
      task.error = null;
      task.status = "succeeded";
      task.updatedAt = clock();
      persist(task);
      record({ type: "task.succeeded", taskId, toolId: tool.id, attempt: task.attempts });
    } catch (error) {
      if (task.status === "cancelled" || controller.signal.aborted) {
        task.status = "cancelled";
        task.error = null;
        task.updatedAt = clock();
        persist(task);
        record({ type: "task.cancelled", taskId, toolId: tool.id, attempt: task.attempts });
      } else {
        task.error = String(error?.message ?? error).slice(0, 1000);
        task.status = "failed";
        task.updatedAt = clock();
        persist(task);
        record({ type: "task.failed", taskId, toolId: tool.id, attempt: task.attempts, error: task.error });
      }
    } finally {
      active.delete(taskId);
    }
    return structuredClone(task);
  }
  function retryTask(taskId) {
    const task = tasks.get(taskId);
    if (!task) throw new Error("Unknown task");
    if (task.status !== "failed") throw new Error("Only failed tasks can be retried");
    if (task.attempts >= task.maxAttempts) throw new Error("Task retry limit reached");
    task.status = "pending_approval";
    task.error = null;
    task.result = null;
    task.updatedAt = clock();
    persist(task);
    record({ type: "task.retry_requested", taskId, toolId: task.toolId, nextAttempt: task.attempts + 1 });
    return structuredClone(task);
  }
  function cancelTask(taskId) {
    const task = tasks.get(taskId);
    if (!task || ["succeeded", "failed", "cancelled"].includes(task.status)) return false;
    task.status = "cancelled";
    task.updatedAt = clock();
    active.get(taskId)?.abort(new Error("Task cancelled"));
    persist(task);
    record({ type: "task.cancelled", taskId });
    return true;
  }
  return Object.freeze({
    registerTool, createTask, approveAndRun, retryTask, cancelTask,
    getTask: id => tasks.has(id) ? structuredClone(tasks.get(id)) : null,
    listTasks: () => [...tasks.values()].map(task => structuredClone(task)),
    listTools: () => [...tools.values()].map(({ execute, ...meta }) => meta),
    getAuditLog: () => audit.map(x => ({ ...x }))
  });
}
