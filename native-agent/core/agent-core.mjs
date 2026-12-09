/**
 * SHOW OS TINYFISH · BY MUELLE — dependency-free safe orchestration core.
 * No shell execution, network access, credential storage, or implicit approvals.
 */
export function createAgentRuntime({ actor, role = "operator", authorize = () => false, clock = () => new Date().toISOString() } = {}) {
  if (!actor) throw new TypeError("actor is required");
  const tools = new Map(), tasks = new Map(), audit = [];
  const record = event => audit.push(Object.freeze({ at: clock(), actor, ...event }));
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
    tasks.set(id, task); record({ type: "task.created", taskId: id, toolId, status: task.status });
    return structuredClone(task);
  }
  async function approveAndRun(taskId, approval = {}) {
    const task = tasks.get(taskId);
    if (!task) throw new Error("Unknown task");
    if (task.status !== "pending_approval") throw new Error("Task is not awaiting approval");
    const tool = tools.get(task.toolId);
    if (!tool) throw new Error("Tool is not registered");
    const granted = new Set(approval.permissions ?? []);
    const required = new Set([...tool.permissions, ...task.permissions]);
    const missing = [...required].filter(p => !granted.has(p) && !authorize(actor, role, p));
    if (["high", "critical"].includes(tool.risk) && (approval.confirmed !== true || !approval.approver)) throw new Error("Explicit human approval required");
    if (missing.length) throw new Error("Missing permissions: " + missing.join(", "));
    task.status = "running"; record({ type: "task.started", taskId, toolId: tool.id, risk: tool.risk });
    try {
      const result = await tool.execute(structuredClone(task.input), { actor, role, taskId });
      task.result = result ?? null; task.status = "succeeded";
      record({ type: "task.succeeded", taskId, toolId: tool.id });
    } catch (error) {
      task.error = String(error?.message ?? error); task.status = "failed";
      record({ type: "task.failed", taskId, toolId: tool.id, error: task.error });
    }
    return structuredClone(task);
  }
  function cancelTask(taskId) {
    const task = tasks.get(taskId);
    if (!task || ["succeeded", "failed", "cancelled"].includes(task.status)) return false;
    task.status = "cancelled"; record({ type: "task.cancelled", taskId }); return true;
  }
  return Object.freeze({
    registerTool, createTask, approveAndRun, cancelTask,
    getTask: id => tasks.has(id) ? structuredClone(tasks.get(id)) : null,
    listTools: () => [...tools.values()].map(({ execute, ...meta }) => meta),
    getAuditLog: () => audit.map(x => ({ ...x }))
  });
}
