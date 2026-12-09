import test from "node:test";
import assert from "node:assert/strict";
import { createAgentRuntime } from "./agent-core.mjs";

test("high-risk actions require externally verified human approval", async () => {
  const agent = createAgentRuntime({ actor: "tester", authorize: () => true, verifyApproval: a => a?.signed === true });
  agent.registerTool({ id: "publish", risk: "high", permissions: ["content:publish"], execute: async () => "ok" });
  const task = agent.createTask({ goal: "publish test", toolId: "publish" });
  await assert.rejects(agent.approveAndRun(task.id, { signed: false }), /Verified human approval/);
  const done = await agent.approveAndRun(task.id, { signed: true });
  assert.equal(done.status, "succeeded");
});

test("caller-supplied permissions cannot grant themselves access", async () => {
  const agent = createAgentRuntime({ actor: "tester" });
  agent.registerTool({ id: "read", permissions: ["browser:read"], execute: async () => ({ title: "demo" }) });
  const task = agent.createTask({ goal: "read page", toolId: "read" });
  await assert.rejects(agent.approveAndRun(task.id, { permissions: ["browser:read"] }), /Missing permissions/);
  assert.equal(agent.getAuditLog().at(-1).type, "task.created");
});

test("cancellation is terminal", () => {
  const agent = createAgentRuntime({ actor: "tester" });
  agent.registerTool({ id: "noop", permissions: [], execute: async () => true });
  const task = agent.createTask({ goal: "cancel", toolId: "noop" });
  assert.equal(agent.cancelTask(task.id), true);
  assert.equal(agent.getTask(task.id).status, "cancelled");
  assert.equal(agent.cancelTask(task.id), false);
});
