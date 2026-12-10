import { randomUUID } from "node:crypto";
import { validateAgentPlan } from "../planner/plan-validator.mjs";
import { executeAgentPlan } from "../planner/orchestrator.mjs";

/** Composite local workflow tool. Each scheduled invocation has a unique idempotency namespace. */
export function createReadonlyWorkflowTool({ runtime } = {}) {
  if (!runtime || typeof runtime.listTools !== "function") throw new TypeError("Agent runtime is required");
  return Object.freeze({
    id: "agent.workflow.readonly",
    version: "1.0.0",
    description: "Execute a validated multi-step workflow using public browser reads and local summaries only.",
    permissions: ["browser:read"],
    risk: "low",
    execute: async (input, context = {}) => {
      const tools = runtime.listTools().filter(tool =>
        ["browser.read", "research.summarize"].includes(tool.id) && (tool.risk || "low") === "low"
      );
      if (!tools.length) throw new Error("No approved low-risk read tools are registered");
      const validated = validateAgentPlan(input?.plan, tools);
      if (validated.needsClarification || !validated.steps.length) throw new Error("The plan needs clarification and cannot be scheduled");
      const invocationId = String(context.taskId || randomUUID()).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 60);
      const plan = {
        ...validated,
        id: "auto-" + invocationId,
        steps: validated.steps.map(step => ({
          ...step, idempotencyKey: "automation:" + invocationId + ":" + step.id
        }))
      };
      const result = await executeAgentPlan({
        runtime, plan, approvals: {}, allowedToolIds: ["browser.read", "research.summarize"]
      });
      if (result.status !== "succeeded") throw new Error("Read-only workflow ended with status: " + result.status);
      return result;
    }
  });
}
