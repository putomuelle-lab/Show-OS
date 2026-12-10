import { validateAgentPlan } from "./plan-validator.mjs";

export async function executeAgentPlan({ runtime, plan, approvals = {}, allowedToolIds = null, executionContext = {} } = {}) {
  if (!runtime || typeof runtime.listTools !== "function" || typeof runtime.createTask !== "function" || typeof runtime.approveAndRun !== "function") {
    throw new TypeError("A compatible agent runtime is required");
  }
  const toolCatalog = runtime.listTools();
  const allowedTools = allowedToolIds === null ? toolCatalog : toolCatalog.filter(tool => allowedToolIds.includes(tool.id));
  const validated = validateAgentPlan(plan, allowedTools);
  if (validated.needsClarification) return { planId: validated.id, goal: validated.goal, status: "needs_clarification", results: [] };
  const outcomes = new Map();
  const results = [];
  for (const step of validated.steps) {
    const blockedBy = step.dependsOn.filter(id => outcomes.get(id)?.status !== "succeeded");
    if (blockedBy.length) {
      const blocked = { stepId: step.id, status: "blocked", blockedBy };
      outcomes.set(step.id, blocked); results.push(blocked); continue;
    }
    const task = runtime.createTask({
      goal: step.goal, toolId: step.toolId, input: step.input,
      idempotencyKey: step.idempotencyKey
    });
    let outcome = { stepId: step.id, taskId: task.id, status: task.status, risk: step.risk };
    if (task.status === "succeeded") {
      outcome = { ...outcome, status: "succeeded", result: task.result, reused: true };
    } else if (task.status !== "pending_approval") {
      outcome = { ...outcome, status: task.status, error: task.error || "Task is not ready to execute" };
    } else if (step.risk !== "low" && !Object.hasOwn(approvals, step.id)) {
      outcome = { ...outcome, status: "pending_approval", approvalRequired: true };
    } else {
      try {
        const completed = await runtime.approveAndRun(task.id, approvals[step.id] || {}, executionContext);
        outcome = { ...outcome, status: completed.status, result: completed.result, error: completed.error || null };
      } catch (error) {
        outcome = { ...outcome, status: "pending_approval", approvalRequired: true, error: String(error?.message || error).slice(0, 500) };
      }
    }
    outcomes.set(step.id, outcome);
    results.push(outcome);
    if (outcome.status !== "succeeded") {
      for (const remaining of validated.steps.slice(validated.steps.indexOf(step) + 1)) {
        const blocked = { stepId: remaining.id, status: "blocked", blockedBy: [step.id] };
        outcomes.set(remaining.id, blocked); results.push(blocked);
      }
      break;
    }
  }
  return { planId: validated.id, goal: validated.goal, status: results.every(x => x.status === "succeeded") ? "succeeded" : results.some(x => x.status === "pending_approval") ? "pending_approval" : "blocked", results };
}
