const ID = /^[a-zA-Z0-9_-]{1,80}$/;
const plainObject = value => value !== null && typeof value === "object" && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;

export function validateAgentPlan(plan, toolCatalog, { maxSteps = 10, maxInputBytes = 16_384 } = {}) {
  if (!plainObject(plan)) throw new TypeError("Plan must be a plain object");
  if (typeof plan.id !== "string" || !ID.test(plan.id)) throw new TypeError("Plan id is required and must be a safe identifier");
  if (typeof plan.goal !== "string" || !plan.goal.trim() || plan.goal.length > 1000) throw new TypeError("Plan goal is required and limited to 1000 characters");
  if (!Array.isArray(plan.steps) || plan.steps.length > maxSteps) throw new RangeError("Plan must contain 0 to " + maxSteps + " steps");
  if (plan.steps.length === 0 && plan.needsClarification !== true) throw new RangeError("An empty plan must explicitly request clarification");
  if (plan.steps.length === 0) return Object.freeze({ id: plan.id, goal: plan.goal.trim(), steps: [], needsClarification: true });
  if (!Array.isArray(toolCatalog)) throw new TypeError("Tool catalog is required");
  const tools = new Map(toolCatalog.map(tool => [tool.id, tool]));
  const seen = new Set(), idempotencyKeys = new Set();
  const steps = [];
  for (const raw of plan.steps) {
    if (!plainObject(raw) || typeof raw.id !== "string" || !ID.test(raw.id) || seen.has(raw.id)) throw new TypeError("Each step needs a unique safe id");
    if (typeof raw.toolId !== "string" || !tools.has(raw.toolId)) throw new Error("Plan references an unregistered tool: " + String(raw.toolId));
    if (typeof raw.goal !== "string" || !raw.goal.trim() || raw.goal.length > 1000) throw new TypeError("Step goal is required and limited to 1000 characters");
    if (!plainObject(raw.input)) throw new TypeError("Step input must be a plain JSON object");
    if (Buffer.byteLength(JSON.stringify(raw.input), "utf8") > maxInputBytes) throw new RangeError("Step input is too large");
    const dependsOn = raw.dependsOn ?? [];
    if (!Array.isArray(dependsOn) || dependsOn.some(id => typeof id !== "string" || !seen.has(id)) || new Set(dependsOn).size !== dependsOn.length) {
      throw new Error("Dependencies must reference unique earlier steps only");
    }
    const idempotencyKey = raw.idempotencyKey ?? ("plan:" + plan.id + ":" + raw.id);
    if (typeof idempotencyKey !== "string" || !idempotencyKey.trim() || idempotencyKey.length > 200 || idempotencyKeys.has(idempotencyKey)) {
      throw new TypeError("Invalid or duplicate step idempotency key");
    }
    idempotencyKeys.add(idempotencyKey);
    const tool = tools.get(raw.toolId);
    steps.push({
      id: raw.id, toolId: raw.toolId, goal: raw.goal.trim(),
      input: structuredClone(raw.input), dependsOn: [...dependsOn],
      idempotencyKey, risk: tool.risk || "low"
    });
    seen.add(raw.id);
  }
  return Object.freeze({ id: plan.id, goal: plan.goal.trim(), steps });
}
