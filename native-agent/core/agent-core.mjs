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
  const persist = task => persistence.saveTask(structuredClone(task));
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
  function createTask({ goal, toolId, input, permissions = [] }) {
    if (!goal || !toolId) throw new TypeError("goal and toolId are required");
    const id = "task_" + crypto.randomUUID();
    const task = { id, goal, toolId, input, permissions: [...permissions], status: "pending_approval", result: null, error: null, createdAt: clock() };
    tasks.set(id, task); persist(task);
    record({ type: "task.created", taskId: id, toolId, status: task.status });
    return structuredClone(task);
  }
  async function approveAndRun(taskId, approval = {}) {
    const task = tasks.get(taskId);
    if (!task) throw new Error("Unknown task");
    if (task.status !== "pending_approval") throw new Error("Task is not awaiting approval");
    const tool = tools.get(task.toolId);
    if (!tool) throw new Error("Tool is not registered");
    const required = new Set([...tool.permissions, ...task.permissions]);
    const missing = [...required].filter(p => !authorize(actor, role, p));
    if (missing.length) throw new Error("Missing permissions: " + missing.join(", "));
    if (["high", "critical"].includes(tool.risk) && !verifyApproval(approval, structuredClone(task), tool)) throw new Error("Verified human approval required");
    const controller = new AbortController();
    active.set(taskId, controller);
    task.status = "running"; persist(task);
    record({ type: "task.started", taskId, toolId: tool.id, risk: tool.risk });
    try {
      const result = await tool.execute(structuredClone(task.input), { actor, role, taskId, signal: controller.signal });
      if (task.status === "cancelled") return structuredClone(task);
      task.result = result ?? null; task.status = "succeeded"; persist(task);
      record({ type: "task.succeeded", taskId, toolId: tool.id });
    } catch (error) {
      if (task.status === "cancelled" || controller.signal.aborted) {
        task.status = "cancelled";
        task.error = null;
        persist(task);
        record({ type: "task.cancelled", taskId, toolId: tool.id });
      } else {
        task.error = String(error?.message ?? error); task.status = "failed"; persist(task);
        record({ type: "task.failed", taskId, toolId: tool.id, error: task.error });
      }
    } finally {
      active.delete(taskId);
    }
    return structuredClone(task);
  }
  function cancelTask(taskId) {
    const task = tasks.get(taskId);
    if (!task || ["succeeded", "failed", "cancelled"].includes(task.status)) return false;
    task.status = "cancelled";
    active.get(taskId)?.abort(new Error("Task cancelled"));
    persist(task);
    record({ type: "task.cancelled", taskId });
    return true;
  }
  return Object.freeze({
    registerTool, createTask, approveAndRun, cancelTask,
    getTask: id => tasks.has(id) ? structuredClone(tasks.get(id)) : null,
    listTools: () => [...tools.values()].map(({ execute, ...meta }) => meta),
    getAuditLog: () => audit.map(x => ({ ...x }))
  });
}
