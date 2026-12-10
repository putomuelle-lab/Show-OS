import test from "node:test";
import assert from "node:assert/strict";
import { validateAgentPlan } from "./plan-validator.mjs";
import { executeAgentPlan } from "./orchestrator.mjs";
import { createAgentRuntime } from "../core/agent-core.mjs";
import { createOllamaPlanner } from "./ollama-planner.mjs";

const tools = [{ id: "browser.read", risk: "low", permissions: ["browser:read"] }, { id: "inventory.reserve", risk: "high", permissions: ["inventory:reserve"] }];
const plan = { id: "p1", goal: "Read then reserve", steps: [
  { id: "read", toolId: "browser.read", goal: "Read stock policy", input: { url: "https://docs.example.org" } },
  { id: "reserve", toolId: "inventory.reserve", goal: "Reserve stock", input: { itemId: "i1" }, dependsOn: ["read"] }
] };

test("plan validator accepts only registered typed tools and earlier dependencies", () => {
  const clean = validateAgentPlan(plan, tools);
  assert.equal(clean.steps.length, 2);
  assert.equal(clean.steps[1].idempotencyKey, "plan:p1:reserve");
  assert.throws(() => validateAgentPlan({ ...plan, steps: [{ ...plan.steps[0], toolId: "shell.exec" }] }, tools), /unregistered tool/);
  assert.throws(() => validateAgentPlan({ ...plan, steps: [{ ...plan.steps[0], dependsOn: ["later"] }] }, tools), /earlier steps/);
  assert.throws(() => validateAgentPlan({ ...plan, steps: Array(11).fill(plan.steps[0]) }, tools), /1 to 10/);
});

test("orchestrator runs low-risk steps and stops at human approval boundary", async () => {
  const runtime = createAgentRuntime({ actor: "planner", authorize: (_a,_r,p) => p === "browser:read", verifyApproval: () => false });
  runtime.registerTool({ id: "browser.read", risk: "low", permissions: ["browser:read"], execute: async () => ({ ok: true }) });
  runtime.registerTool({ id: "inventory.reserve", risk: "high", permissions: ["inventory:reserve"], execute: async () => ({ reserved: true }) });
  const result = await executeAgentPlan({ runtime, plan });
  assert.equal(result.status, "pending_approval");
  assert.equal(result.results[0].status, "succeeded");
  assert.equal(result.results[1].status, "pending_approval");
  assert.equal(result.results[1].approvalRequired, true);
});

test("orchestrator blocks dependent steps after failed prerequisite", async () => {
  const runtime = createAgentRuntime({ actor: "planner", authorize: () => true });
  runtime.registerTool({ id: "browser.read", risk: "low", permissions: [], execute: async () => { throw new Error("read failed"); } });
  runtime.registerTool({ id: "inventory.reserve", risk: "low", permissions: [], execute: async () => ({ reserved: true }) });
  const result = await executeAgentPlan({ runtime, plan });
  assert.equal(result.status, "blocked");
  assert.equal(result.results[1].status, "blocked");
});

test("Ollama planner is loopback-only, requests JSON and returns parsed plan", async () => {
  let request;
  const planner = createOllamaPlanner({
    model: "qwen-local",
    fetchImpl: async (url, options) => {
      request = { url: String(url), options };
      return new Response(JSON.stringify({ message: { content: JSON.stringify(plan) } }), { status: 200 });
    }
  });
  const result = await planner.plan({ goal: "Read and reserve", tools });
  assert.equal(result.id, "p1");
  assert.equal(request.url, "http://127.0.0.1:11434/api/chat");
  assert.equal(JSON.parse(request.options.body).format, "json");
  assert.throws(() => createOllamaPlanner({ baseUrl: "https://api.example.com", model: "remote" }), /loopback/);
});

test("Ollama planner rejects invalid model output", async () => {
  const planner = createOllamaPlanner({ model: "qwen-local", fetchImpl: async () => new Response(JSON.stringify({ message: { content: "not json" } }), { status: 200 }) });
  await assert.rejects(planner.plan({ goal: "test", tools }), /invalid plan JSON/);
});

test("planner can return an explicit clarification request without executing tools", async () => {
  const planner = createOllamaPlanner({
    model: "qwen-local",
    fetchImpl: async () => new Response(JSON.stringify({ message: { content: JSON.stringify({ id: "clarify-1", goal: "Missing event date", needsClarification: true, steps: [] }) } }), { status: 200 })
  });
  const result = await planner.plan({ goal: "Schedule an event", tools: [] });
  assert.equal(result.needsClarification, true);
  assert.deepEqual(result.steps, []);
});
