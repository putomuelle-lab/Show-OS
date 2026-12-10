import test from "node:test";
import assert from "node:assert/strict";
import { createAgentRuntime } from "../core/agent-core.mjs";
import { createReadonlyWorkflowTool } from "./readonly-workflow.mjs";

function setup() {
  const runtime = createAgentRuntime({ actor: "workflow-test", authorize: () => true });
  const calls = [];
  runtime.registerTool({
    id: "browser.read", risk: "low", permissions: ["browser:read"],
    execute: async input => { calls.push(input.url); return { title: input.url, text: "public page" }; }
  });
  runtime.registerTool({
    id: "research.summarize", risk: "low", permissions: ["browser:read"],
    execute: async input => ({ summary: "summary for " + input.url })
  });
  const workflow = createReadonlyWorkflowTool({ runtime });
  runtime.registerTool(workflow);
  return { runtime, calls, workflow };
}
const samplePlan = () => ({
  id: "research-plan", goal: "Read two public documentation pages",
  steps: [
    { id: "read-a", toolId: "browser.read", goal: "Read page A", input: { url: "https://docs.example.org/a" }, dependsOn: [] },
    { id: "read-b", toolId: "browser.read", goal: "Read page B", input: { url: "https://docs.example.org/b" }, dependsOn: ["read-a"] }
  ]
});

test("composite workflow executes validated browser reads in dependency order", async () => {
  const { calls, workflow } = setup();
  const result = await workflow.execute({ plan: samplePlan() }, { taskId: "task-001" });
  assert.equal(result.status, "succeeded");
  assert.deepEqual(calls, ["https://docs.example.org/a", "https://docs.example.org/b"]);
  assert.equal(result.results.length, 2);
});

test("each scheduled invocation gets a distinct child-task idempotency namespace", async () => {
  const { runtime, workflow } = setup();
  await workflow.execute({ plan: samplePlan() }, { taskId: "task-001" });
  await workflow.execute({ plan: samplePlan() }, { taskId: "task-002" });
  const childTasks = runtime.listTasks().filter(task => task.toolId === "browser.read");
  assert.equal(childTasks.length, 4);
  assert.equal(new Set(childTasks.map(task => task.idempotencyKey)).size, 4);
});

test("composite workflow can invoke the local research summary tool", async () => {
  const { workflow } = setup();
  const plan = {
    id: "summary-plan", goal: "Summarize official documentation",
    steps: [{ id: "summary", toolId: "research.summarize", goal: "Summarize the manual", input: { url: "https://docs.example.org/manual" }, dependsOn: [] }]
  };
  const result = await workflow.execute({ plan }, { taskId: "summary-task" });
  assert.equal(result.status, "succeeded");
  assert.match(result.results[0].result.summary, /docs.example.org/);
});

test("workflow refuses clarification plans and unregistered tools", async () => {
  const { workflow } = setup();
  await assert.rejects(() => workflow.execute({ plan: { id: "ask", goal: "Need details", needsClarification: true, steps: [] } }, { taskId: "task-003" }), /clarification/);
  const invalid = samplePlan();
  invalid.steps[0].toolId = "inventory.write";
  await assert.rejects(() => workflow.execute({ plan: invalid }, { taskId: "task-004" }), /unregistered tool/);
});

test("workflow fails closed when any child step fails", async () => {
  const runtime = createAgentRuntime({ actor: "workflow-test", authorize: () => true });
  runtime.registerTool({ id: "browser.read", risk: "low", permissions: ["browser:read"], execute: async () => { throw new Error("read failed"); } });
  const workflow = createReadonlyWorkflowTool({ runtime });
  await assert.rejects(() => workflow.execute({ plan: samplePlan() }, { taskId: "task-005" }), /ended with status: blocked/);
});
