import test from "node:test";
import assert from "node:assert/strict";
import { createAgentRuntime } from "./core/agent-core.mjs";
import { createAutomationScheduler } from "./automation-scheduler.mjs";

function memoryStore() {
  const schedules = new Map(), audit = [];
  return {
    listSchedules: () => [...schedules.values()].map(item => structuredClone(item)),
    saveSchedule: item => schedules.set(item.id, structuredClone(item)),
    deleteSchedule: id => schedules.delete(id),
    appendAudit: event => audit.push(event),
    listAudit: () => [...audit]
  };
}

test("due low-risk automation runs once and is idempotent across repeated ticks", async () => {
  let now = "2026-12-10T10:00:00.000Z", calls = 0;
  const store = memoryStore();
  const runtime = createAgentRuntime({ actor: "scheduler", authorize: () => true, clock: () => now });
  runtime.registerTool({ id: "report.read", risk: "low", permissions: [], execute: async () => { calls += 1; return { report: true }; } });
  const scheduler = createAutomationScheduler({ runtime, store, clock: () => now });
  scheduler.addSchedule({ id: "daily-report", goal: "Generate report", toolId: "report.read", intervalMs: 60_000, nextRunAt: now });
  const first = await scheduler.tick();
  const second = await scheduler.tick();
  assert.equal(first.length, 1);
  assert.equal(first[0].task.status, "succeeded");
  assert.equal(scheduler.getSchedule("daily-report").lastStatus, "succeeded");
  assert.equal(second.length, 0);
  assert.equal(calls, 1);
  assert.equal(store.listAudit().filter(item => item.type === "automation.dispatched").length, 1);
});

test("medium and high-risk scheduled work remains pending human approval", async () => {
  const store = memoryStore();
  const runtime = createAgentRuntime({ actor: "scheduler", authorize: () => true, verifyApproval: () => false, clock: () => "2026-12-10T10:00:00.000Z" });
  runtime.registerTool({ id: "change.config", risk: "medium", permissions: [], execute: async () => "changed" });
  const scheduler = createAutomationScheduler({ runtime, store, clock: () => "2026-12-10T10:00:00.000Z" });
  scheduler.addSchedule({ id: "config-change", goal: "Change config", toolId: "change.config", intervalMs: 60_000 });
  const [result] = await scheduler.tick();
  assert.equal(result.status, "pending_approval");
  assert.equal(result.task.status, "pending_approval");
  assert.equal(scheduler.getSchedule("config-change").lastStatus, "pending_approval");
});

test("disabled schedules do not run and can be resumed", async () => {
  let calls = 0;
  const store = memoryStore();
  const runtime = createAgentRuntime({ actor: "scheduler", authorize: () => true, clock: () => "2026-12-10T10:00:00.000Z" });
  runtime.registerTool({ id: "read", permissions: [], execute: async () => { calls += 1; return true; } });
  const scheduler = createAutomationScheduler({ runtime, store, clock: () => "2026-12-10T10:00:00.000Z" });
  scheduler.addSchedule({ id: "paused-job", goal: "Read", toolId: "read", intervalMs: 60_000, enabled: false });
  assert.equal((await scheduler.tick()).length, 0);
  scheduler.setEnabled("paused-job", true);
  assert.equal((await scheduler.tick()).length, 1);
  assert.equal(calls, 1);
});

test("scheduler persists definitions and validates intervals", () => {
  const store = memoryStore();
  const runtime = createAgentRuntime({ actor: "scheduler" });
  runtime.registerTool({ id: "persist.read", permissions: [], execute: async () => true });
  const scheduler = createAutomationScheduler({ runtime, store, clock: () => "2026-12-10T10:00:00.000Z" });
  scheduler.addSchedule({ id: "persist-job", goal: "Persist", toolId: "persist.read", intervalMs: 60_000 });
  assert.throws(() => scheduler.addSchedule({ id: "missing-job", goal: "Missing", toolId: "missing", intervalMs: 60_000 }), /not registered/);
  const restored = createAutomationScheduler({ runtime, store, clock: () => "2026-12-10T10:00:00.000Z" });
  assert.equal(restored.listSchedules().length, 1);
  assert.throws(() => scheduler.addSchedule({ id: "too-fast", goal: "Bad", toolId: "persist.read", intervalMs: 1000 }), /60 seconds/);
  assert.equal(scheduler.removeSchedule("persist-job"), true);
  assert.equal(scheduler.removeSchedule("persist-job"), false);
});

test("unknown tools are skipped with an auditable error instead of silently running", async () => {
  const store = memoryStore();
  const runtime = createAgentRuntime({ actor: "scheduler" });
  const unregister = runtime.registerTool({ id: "temporary.read", permissions: [], execute: async () => true });
  const scheduler = createAutomationScheduler({ runtime, store, clock: () => "2026-12-10T10:00:00.000Z" });
  scheduler.addSchedule({ id: "missing-tool", goal: "Do work", toolId: "temporary.read", intervalMs: 60_000 });
  unregister();
  const [result] = await scheduler.tick();
  assert.equal(result.status, "skipped");
  assert.match(result.error, /not registered/);
  assert.ok(store.listAudit().some(item => item.type === "automation.skipped"));
});

test("scheduler can be started and stopped without duplicate timers", () => {
  const store = memoryStore();
  const runtime = createAgentRuntime({ actor: "scheduler" });
  let callback = null, cleared = false, interval = 0;
  const scheduler = createAutomationScheduler({
    runtime, store,
    setIntervalFn: (fn, ms) => { callback = fn; interval = ms; return { unref() {} }; },
    clearIntervalFn: () => { cleared = true; }
  });
  assert.equal(scheduler.start({ pollIntervalMs: 2000 }), true);
  assert.equal(interval, 2000);
  assert.equal(scheduler.start(), false);
  assert.equal(typeof callback, "function");
  assert.equal(scheduler.stop(), true);
  assert.equal(cleared, true);
  assert.equal(scheduler.stop(), false);
  assert.throws(() => scheduler.start({ pollIntervalMs: 100 }), /1 and 60 seconds/);
});



test("failed scheduled reads expose failure state and audit the error", async () => {
  const store = memoryStore();
  const runtime = createAgentRuntime({ actor: "scheduler", authorize: () => true, clock: () => "2026-12-10T10:00:00.000Z" });
  runtime.registerTool({ id: "unstable.read", risk: "low", permissions: [], execute: async () => { throw new Error("temporary network failure"); } });
  const scheduler = createAutomationScheduler({ runtime, store, clock: () => "2026-12-10T10:00:00.000Z" });
  scheduler.addSchedule({ id: "unstable-job", goal: "Read a public manual", toolId: "unstable.read", intervalMs: 60000 });
  const [result] = await scheduler.tick();
  assert.equal(result.status, "failed");
  assert.equal(scheduler.getSchedule("unstable-job").lastStatus, "failed");
  assert.match(scheduler.getSchedule("unstable-job").lastError, /temporary network failure/);
  assert.ok(store.listAudit().some(event => event.type === "automation.failed"));
});
