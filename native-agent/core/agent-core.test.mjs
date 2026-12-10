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
  assert.equal(done.attempts, 1);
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

test("idempotency key prevents duplicate task creation and rejects key reuse for another task", () => {
  const agent = createAgentRuntime({ actor: "tester" });
  const first = agent.createTask({ goal: "sync event", toolId: "sync", input: { eventId: "e1" }, idempotencyKey: "event:e1:sync" });
  const duplicate = agent.createTask({ goal: "sync event", toolId: "sync", input: { eventId: "e1" }, idempotencyKey: "event:e1:sync" });
  assert.equal(duplicate.id, first.id);
  assert.equal(agent.listTasks().length, 1);
  assert.throws(() => agent.createTask({ goal: "delete event", toolId: "delete", idempotencyKey: "event:e1:sync" }), /different task/);
});

test("failed task can be retried explicitly and each attempt is counted", async () => {
  let calls = 0;
  const agent = createAgentRuntime({ actor: "tester", authorize: () => true });
  agent.registerTool({ id: "flaky-read", permissions: [], execute: async () => {
    calls += 1;
    if (calls === 1) throw new Error("temporary failure");
    return "recovered";
  } });
  const task = agent.createTask({ goal: "read source", toolId: "flaky-read", maxAttempts: 2 });
  const failed = await agent.approveAndRun(task.id);
  assert.equal(failed.status, "failed");
  assert.equal(failed.attempts, 1);
  const retry = agent.retryTask(task.id);
  assert.equal(retry.status, "pending_approval");
  const done = await agent.approveAndRun(task.id);
  assert.equal(done.status, "succeeded");
  assert.equal(done.attempts, 2);
  assert.equal(done.result, "recovered");
  assert.equal(agent.getAuditLog().filter(event => event.type === "task.started").length, 2);
});

test("retry limits and task states are enforced", async () => {
  const agent = createAgentRuntime({ actor: "tester" });
  agent.registerTool({ id: "always-fails", permissions: [], execute: async () => { throw new Error("no"); } });
  const task = agent.createTask({ goal: "bounded retry", toolId: "always-fails", maxAttempts: 1 });
  await agent.approveAndRun(task.id);
  assert.throws(() => agent.retryTask(task.id), /retry limit/);
  assert.throws(() => agent.retryTask("missing"), /Unknown task/);
  assert.throws(() => agent.createTask({ goal: "bad", toolId: "x", maxAttempts: 99 }), /maxAttempts/);
});

test("persisted idempotency keys are reconstructed after runtime restart", () => {
  const tasks = new Map(), audit = [];
  const store = {
    listTasks: () => [...tasks.values()], listAudit: () => [...audit],
    saveTask: task => tasks.set(task.id, task), appendAudit: event => audit.push(event)
  };
  const firstRuntime = createAgentRuntime({ actor: "tester", store });
  const first = firstRuntime.createTask({ goal: "resume job", toolId: "resume", idempotencyKey: "resume:42" });
  const restarted = createAgentRuntime({ actor: "tester", store });
  const duplicate = restarted.createTask({ goal: "resume job", toolId: "resume", idempotencyKey: "resume:42" });
  assert.equal(duplicate.id, first.id);
  assert.equal(restarted.listTasks().length, 1);
});

test("medium-risk actions also require verified human approval", async () => {
  const agent = createAgentRuntime({ actor: "tester", authorize: () => true, verifyApproval: a => a?.verified === true });
  agent.registerTool({ id: "update-record", risk: "medium", permissions: ["record:update"], execute: async () => "updated" });
  const task = agent.createTask({ goal: "update record", toolId: "update-record" });
  await assert.rejects(agent.approveAndRun(task.id), /Verified human approval/);
  const done = await agent.approveAndRun(task.id, { verified: true });
  assert.equal(done.status, "succeeded");
});

test("ephemeral execution context reaches a tool but neither secrets nor sensitive results persist", async () => {
  const saved = [];
  const store = {
    listTasks: () => [], listAudit: () => [],
    saveTask: task => saved.push(structuredClone(task)),
    appendAudit: () => {}
  };
  const agent = createAgentRuntime({ actor: "tester", authorize: () => true, store });
  let observed = null;
  agent.registerTool({
    id: "supabase.read", risk: "low", permissions: ["supabase:read"], persistResult: false,
    execute: async (_input, context) => { observed = context.supabaseAccessToken; return { rows: [{ title: "Private event" }] }; }
  });
  const task = agent.createTask({ goal: "Read events", toolId: "supabase.read", input: { table: "showos_events" } });
  const result = await agent.approveAndRun(task.id, {}, { supabaseAccessToken: "user-session-secret" });
  assert.equal(observed, "user-session-secret");
  assert.equal(result.result.rows[0].title, "Private event");
  const persisted = saved.at(-1);
  assert.equal(persisted.result, null);
  assert.equal(persisted.resultRedacted, true);
  assert.equal(JSON.stringify(persisted).includes("user-session-secret"), false);
});

test("ephemeral execution context reaches a tool but neither secrets nor sensitive results persist", async () => {
  const saved = [];
  const store = { listTasks: () => [], listAudit: () => [], saveTask: task => saved.push(structuredClone(task)), appendAudit: () => {} };
  const agent = createAgentRuntime({ actor: "tester", authorize: () => true, store });
  let observed = null;
  agent.registerTool({ id: "supabase.read", risk: "low", permissions: ["supabase:read"], persistResult: false,
    execute: async (_input, context) => { observed = context.supabaseAccessToken; return { rows: [{ title: "Private event" }] }; } });
  const task = agent.createTask({ goal: "Read events", toolId: "supabase.read", input: { table: "showos_events" } });
  const result = await agent.approveAndRun(task.id, {}, { supabaseAccessToken: "user-session-secret" });
  assert.equal(observed, "user-session-secret");
  assert.equal(result.result.rows[0].title, "Private event");
  const persisted = saved.at(-1);
  assert.equal(persisted.result, null);
  assert.equal(persisted.resultRedacted, true);
  assert.equal(JSON.stringify(persisted).includes("user-session-secret"), false);
});
