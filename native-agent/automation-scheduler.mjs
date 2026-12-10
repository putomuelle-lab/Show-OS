/**
 * Persistent interval scheduler for SHOW OS automations.
 * Only low-risk tools may run unattended. All other risk levels create approval-pending tasks.
 */
const MIN_INTERVAL_MS = 60_000;
const MAX_INTERVAL_MS = 30 * 24 * 60 * 60 * 1000;

export function createAutomationScheduler({ runtime, store, clock = () => new Date().toISOString(), setIntervalFn = setInterval, clearIntervalFn = clearInterval } = {}) {
  if (!runtime || typeof runtime.createTask !== "function" || typeof runtime.approveAndRun !== "function" || typeof runtime.listTools !== "function") {
    throw new TypeError("A compatible agent runtime is required");
  }
  for (const method of ["listSchedules", "saveSchedule", "deleteSchedule", "appendAudit"]) {
    if (typeof store?.[method] !== "function") throw new TypeError("Invalid automation store: missing " + method);
  }
  const schedules = new Map(store.listSchedules().map(item => [item.id, item]));
  const inFlight = new Set();
  let timer = null;
  let timer = null;
  const nowMs = value => {
    const parsed = Date.parse(value);
    if (!Number.isFinite(parsed)) throw new TypeError("Invalid schedule timestamp");
    return parsed;
  };
  const persist = schedule => {
    store.saveSchedule(structuredClone(schedule));
    schedules.set(schedule.id, schedule);
  };
  const audit = event => store.appendAudit({ at: clock(), actor: "automation-scheduler", ...event });

  function addSchedule({ id = "auto_" + crypto.randomUUID(), goal, toolId, input = null, permissions = [], intervalMs, nextRunAt = clock(), enabled = true } = {}) {
    if (!/^[a-zA-Z0-9_-]{3,100}$/.test(id)) throw new TypeError("Invalid schedule id");
    if (schedules.has(id)) throw new Error("Schedule already exists");
    if (!goal || !toolId || !Array.isArray(permissions)) throw new TypeError("goal, toolId and permissions are required");
    if (!Number.isInteger(intervalMs) || intervalMs < MIN_INTERVAL_MS || intervalMs > MAX_INTERVAL_MS) {
      throw new RangeError("intervalMs must be between 60 seconds and 30 days");
    }
    nowMs(nextRunAt);
    const schedule = {
      id, goal, toolId, input, permissions: [...permissions], intervalMs,
      nextRunAt: new Date(nowMs(nextRunAt)).toISOString(), enabled: Boolean(enabled),
      createdAt: clock(), lastRunAt: null, lastTaskId: null, lastError: null
    };
    persist(schedule);
    audit({ type: "automation.created", scheduleId: id, toolId, enabled: schedule.enabled, intervalMs });
    return structuredClone(schedule);
  }

  function setEnabled(id, enabled) {
    const schedule = schedules.get(id);
    if (!schedule) throw new Error("Unknown schedule");
    schedule.enabled = Boolean(enabled);
    persist(schedule);
    audit({ type: schedule.enabled ? "automation.enabled" : "automation.disabled", scheduleId: id });
    return structuredClone(schedule);
  }

  function removeSchedule(id) {
    if (!schedules.has(id)) return false;
    store.deleteSchedule(id);
    schedules.delete(id);
    audit({ type: "automation.deleted", scheduleId: id });
    return true;
  }

  async function tick() {
    const now = nowMs(clock());
    const results = [];
    for (const schedule of schedules.values()) {
      if (!schedule.enabled || nowMs(schedule.nextRunAt) > now || inFlight.has(schedule.id)) continue;
      const tool = runtime.listTools().find(item => item.id === schedule.toolId);
      if (!tool) {
        schedule.lastError = "Tool is not registered: " + schedule.toolId;
        schedule.nextRunAt = new Date(now + schedule.intervalMs).toISOString();
        persist(schedule);
        audit({ type: "automation.skipped", scheduleId: schedule.id, reason: schedule.lastError });
        results.push({ scheduleId: schedule.id, status: "skipped", error: schedule.lastError });
        continue;
      }
      inFlight.add(schedule.id);
      const dueAt = schedule.nextRunAt;
      schedule.nextRunAt = new Date(now + schedule.intervalMs).toISOString();
      schedule.lastRunAt = clock();
      schedule.lastError = null;
      persist(schedule);
      try {
        const task = runtime.createTask({
          goal: schedule.goal, toolId: schedule.toolId, input: schedule.input,
          permissions: schedule.permissions,
          idempotencyKey: "schedule:" + schedule.id + ":" + dueAt
        });
        schedule.lastTaskId = task.id;
        persist(schedule);
        let finalTask = task;
        if ((tool.risk || "low") === "low" && task.status === "pending_approval") {
          finalTask = await runtime.approveAndRun(task.id);
        }
        const status = finalTask.status === "succeeded" ? "succeeded" : "pending_approval";
        audit({ type: "automation.dispatched", scheduleId: schedule.id, taskId: task.id, risk: tool.risk || "low", status: finalTask.status });
        results.push({ scheduleId: schedule.id, task: finalTask, status });
      } catch (error) {
        schedule.lastError = String(error?.message || error).slice(0, 500);
        persist(schedule);
        audit({ type: "automation.failed", scheduleId: schedule.id, error: schedule.lastError });
        results.push({ scheduleId: schedule.id, status: "failed", error: schedule.lastError });
      } finally {
        inFlight.delete(schedule.id);
      }
    }
    return results;
  }

  function start({ pollIntervalMs = 5000 } = {}) {
    if (!Number.isInteger(pollIntervalMs) || pollIntervalMs < 1000 || pollIntervalMs > 60_000) {
      throw new RangeError("pollIntervalMs must be between 1 and 60 seconds");
    }
    if (timer) return false;
    timer = setIntervalFn(() => {
      void tick().catch(error => audit({ type: "automation.scheduler_error", error: String(error?.message || error).slice(0, 500) }));
    }, pollIntervalMs);
    timer?.unref?.();
    return true;
  }

  function stop() {
    if (!timer) return false;
    clearIntervalFn(timer);
    timer = null;
    return true;
  }

  function start({ pollIntervalMs = 5000 } = {}) {
    if (!Number.isInteger(pollIntervalMs) || pollIntervalMs < 1000 || pollIntervalMs > 60_000) throw new RangeError("pollIntervalMs must be between 1 and 60 seconds");
    if (timer) return false;
    timer = setIntervalFn(() => { void tick().catch(error => audit({ type: "automation.scheduler_error", error: String(error?.message || error).slice(0, 500) })); }, pollIntervalMs);
    timer?.unref?.();
    return true;
  }
  function stop() {
    if (!timer) return false;
    clearIntervalFn(timer); timer = null; return true;
  }

  return Object.freeze({
    addSchedule, setEnabled, removeSchedule, tick, start, stop, start, stop,
    getSchedule: id => schedules.has(id) ? structuredClone(schedules.get(id)) : null,
    listSchedules: () => [...schedules.values()].map(item => structuredClone(item))
  });
}
