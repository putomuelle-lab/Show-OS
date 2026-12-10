import test from "node:test";
import assert from "node:assert/strict";
import { createBrowserService } from "./browser-service.mjs";

const token = "test-token-with-more-than-thirty-two-characters";
const publicLookup = async () => [{ address: "93.184.216.34", family: 4 }];
function fakeBrowser() {
  const page = {
    route: async () => {},
    goto: async () => {},
    title: async () => "Manual",
    url: () => "https://docs.example.org/manual",
    locator: () => ({ innerText: async () => "Contenido de consulta" })
  };
  return { newContext: async () => ({ newPage: async () => page, close: async () => {} }) };
}
function memoryStore() {
  const tasks = new Map(), audit = [];
  return {
    listTasks: () => [...tasks.values()], listAudit: () => [...audit],
    saveTask: task => tasks.set(task.id, task), appendAudit: event => audit.push(event),
    snapshot: () => ({ tasks: [...tasks.values()], audit: [...audit] })
  };
}

test("browser service requires auth and validates request shape", async t => {
  const server = createBrowserService({ browser: fakeBrowser(), token, allowedHosts: ["docs.example.org"], resolveHost: publicLookup });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = "http://127.0.0.1:" + server.address().port;
  const denied = await fetch(base + "/v1/read", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: "https://docs.example.org" }) });
  assert.equal(denied.status, 401);
  const missing = await fetch(base + "/v1/read", { method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" }, body: JSON.stringify({}) });
  assert.equal(missing.status, 400);
  assert.equal((await fetch(base + "/health")).status, 200);
});

test("successful read creates persistent task and audit events", async t => {
  const store = memoryStore();
  const server = createBrowserService({ browser: fakeBrowser(), token, allowedHosts: ["docs.example.org"], resolveHost: publicLookup, store });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const response = await fetch("http://127.0.0.1:" + server.address().port + "/v1/read", {
    method: "POST",
    headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({ url: "https://docs.example.org/manual" })
  });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.status, "succeeded");
  assert.equal(body.result.mode, "read_only");
  const saved = store.snapshot();
  assert.equal(saved.tasks.length, 1);
  assert.ok(saved.audit.some(event => event.type === "task.succeeded"));
});

test("browser service rejects weak token and empty allowlist", () => {
  assert.throws(() => createBrowserService({ browser: fakeBrowser(), token: "short", allowedHosts: ["docs.example.org"] }), /32 characters/);
  assert.throws(() => createBrowserService({ browser: fakeBrowser(), token, allowedHosts: [] }), /allowlist/);
});

test("browser UI CORS is restricted to configured exact origins", async t => {
  const server = createBrowserService({
    browser: fakeBrowser(), token, allowedHosts: ["docs.example.org"],
    allowedOrigins: ["https://academy.example"], resolveHost: publicLookup
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = "http://127.0.0.1:" + server.address().port;
  const allowed = await fetch(base + "/v1/read", {
    method: "OPTIONS", headers: { Origin: "https://academy.example", "Access-Control-Request-Method": "POST" }
  });
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get("access-control-allow-origin"), "https://academy.example");
  const denied = await fetch(base + "/v1/read", {
    method: "OPTIONS", headers: { Origin: "https://evil.example", "Access-Control-Request-Method": "POST" }
  });
  assert.equal(denied.status, 403);
});

import { DatabaseSync } from "node:sqlite";
import { createSqliteAgentStore } from "../storage/sqlite-store.mjs";

test("one-time pairing issues a scoped token, authorizes reads and supports revocation", async t => {
  const db = new DatabaseSync(":memory:");
  const store = createSqliteAgentStore({ database: db, path: ":memory:" });
  const server = createBrowserService({
    browser: fakeBrowser(), token, allowedHosts: ["docs.example.org"],
    allowedOrigins: ["https://showos.example"], resolveHost: publicLookup, store
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => { store.close(); return new Promise(resolve => server.close(resolve)); });
  const base = "http://127.0.0.1:" + server.address().port;
  const issuedResponse = await fetch(base + "/v1/pairing/code", {
    method: "POST", headers: { authorization: "Bearer " + token }
  });
  assert.equal(issuedResponse.status, 201);
  const issued = await issuedResponse.json();
  assert.equal(issued.singleUse, true);
  const exchangeResponse = await fetch(base + "/v1/pairing/exchange", {
    method: "POST",
    headers: { origin: "https://showos.example", "content-type": "application/json" },
    body: JSON.stringify({ code: issued.code, deviceName: "SHOW OS web panel" })
  });
  assert.equal(exchangeResponse.status, 201);
  const paired = await exchangeResponse.json();
  assert.deepEqual(paired.scopes, ["browser:read"]);
  const readResponse = await fetch(base + "/v1/read", {
    method: "POST",
    headers: { authorization: "Bearer " + paired.token, "content-type": "application/json" },
    body: JSON.stringify({ url: "https://docs.example.org/manual" })
  });
  assert.equal(readResponse.status, 200);
  const listResponse = await fetch(base + "/v1/devices", { headers: { authorization: "Bearer " + token } });
  assert.equal((await listResponse.json()).devices.length, 1);
  const revokedResponse = await fetch(base + "/v1/devices/" + paired.deviceId, {
    method: "DELETE", headers: { authorization: "Bearer " + token }
  });
  assert.equal(revokedResponse.status, 200);
  const deniedRead = await fetch(base + "/v1/read", {
    method: "POST",
    headers: { authorization: "Bearer " + paired.token, "content-type": "application/json" },
    body: JSON.stringify({ url: "https://docs.example.org/manual" })
  });
  assert.equal(deniedRead.status, 401);
});

test("pairing exchange requires an explicitly allowlisted browser origin", async t => {
  const db = new DatabaseSync(":memory:");
  const store = createSqliteAgentStore({ database: db, path: ":memory:" });
  const server = createBrowserService({
    browser: fakeBrowser(), token, allowedHosts: ["docs.example.org"],
    allowedOrigins: ["https://showos.example"], store
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => { store.close(); return new Promise(resolve => server.close(resolve)); });
  const response = await fetch("http://127.0.0.1:" + server.address().port + "/v1/pairing/exchange", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: "this-is-a-long-but-invalid-pairing-code" })
  });
  assert.equal(response.status, 403);
});

test("automation endpoints require the master token and persist scheduled reads", async t => {
  const db = new DatabaseSync(":memory:");
  const store = createSqliteAgentStore({ database: db, path: ":memory:" });
  const server = createBrowserService({
    browser: fakeBrowser(), token, allowedHosts: ["docs.example.org"],
    allowedOrigins: ["https://showos.example"], resolveHost: publicLookup, store
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => { store.close(); return new Promise(resolve => server.close(resolve)); });
  const base = "http://127.0.0.1:" + server.address().port;
  const denied = await fetch(base + "/v1/automations", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({}) });
  assert.equal(denied.status, 403);
  const created = await fetch(base + "/v1/automations", {
    method: "POST",
    headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({ id: "scheduled-read", goal: "Read a public manual", toolId: "browser.read", input: { url: "https://docs.example.org/manual" }, intervalMs: 60000, nextRunAt: "2026-12-10T00:00:00.000Z" })
  });
  assert.equal(created.status, 201);
  const listed = await fetch(base + "/v1/automations", { headers: { authorization: "Bearer " + token } });
  assert.equal((await listed.json()).automations.length, 1);
  const disabled = await fetch(base + "/v1/automations/scheduled-read", {
    method: "PATCH",
    headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({ enabled: false })
  });
  assert.equal((await disabled.json()).automation.enabled, false);
  const removed = await fetch(base + "/v1/automations/scheduled-read", {
    method: "DELETE", headers: { authorization: "Bearer " + token }
  });
  assert.equal((await removed.json()).removed, true);
});



test("native agent health and capabilities require the master token", async t => {
  const server = createBrowserService({
    browser: fakeBrowser(), token, allowedHosts: ["docs.example.org"],
    allowedOrigins: ["https://showos.example"], resolveHost: publicLookup
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = "http://127.0.0.1:" + server.address().port;
  const denied = await fetch(base + "/v1/health");
  assert.equal(denied.status, 401);
  const health = await fetch(base + "/v1/health", { headers: { authorization: "Bearer " + token } });
  const body = await health.json();
  assert.equal(health.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.protocol, "showos-agent/v1");
  assert.equal(body.desktop_control, false);
  const capabilities = await fetch(base + "/v1/capabilities", { headers: { authorization: "Bearer " + token } });
  const data = await capabilities.json();
  assert.deepEqual(data.tools.map(item => item.id), ["browser.read", "agent.workflow.readonly"]);
  assert.deepEqual(data.automation.allowedToolIds, ["browser.read", "agent.workflow.readonly"]);
});

test("local planner proposes a validated plan and explicit execution uses registered read-only tools", async t => {
  const planner = {
    plan: async ({ goal, tools }) => ({
      id: "local-plan-1", goal,
      steps: [{ id: "read-docs", toolId: "browser.read", goal: "Read approved docs", input: { url: "https://docs.example.org/manual" } }]
    })
  };
  const server = createBrowserService({
    browser: fakeBrowser(), token, allowedHosts: ["docs.example.org"],
    allowedOrigins: ["https://showos.example"], resolveHost: publicLookup, planner
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = "http://127.0.0.1:" + server.address().port;
  const planned = await fetch(base + "/v1/plan", {
    method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({ goal: "Read the public manual" })
  });
  const planBody = await planned.json();
  assert.equal(planned.status, 200);
  assert.equal(planBody.executable, true);
  assert.equal(planBody.plan.steps[0].toolId, "browser.read");
  const executed = await fetch(base + "/v1/execute-plan", {
    method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({ plan: planBody.plan })
  });
  const result = await executed.json();
  assert.equal(executed.status, 200);
  assert.equal(result.status, "succeeded");
  assert.equal(result.results[0].status, "succeeded");
});

test("planner endpoint is unavailable without configured local model and rejects unauthenticated requests", async t => {
  const server = createBrowserService({ browser: fakeBrowser(), token, allowedHosts: ["docs.example.org"], resolveHost: publicLookup });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = "http://127.0.0.1:" + server.address().port;
  assert.equal((await fetch(base + "/v1/plan", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ goal: "test" }) })).status, 401);
  const unavailable = await fetch(base + "/v1/plan", { method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" }, body: JSON.stringify({ goal: "test" }) });
  assert.equal(unavailable.status, 503);
});

test("paired browser-read token can plan and execute only browser.read", async t => {
  const db = new DatabaseSync(":memory:");
  const store = createSqliteAgentStore({ database: db, path: ":memory:" });
  const planner = { plan: async ({ goal }) => ({ id: "paired-plan", goal, steps: [{ id: "read", toolId: "browser.read", goal: "Read docs", input: { url: "https://docs.example.org/manual" } }] }) };
  const server = createBrowserService({
    browser: fakeBrowser(), token, allowedHosts: ["docs.example.org"],
    allowedOrigins: ["https://showos.example"], resolveHost: publicLookup, store, planner
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => { store.close(); return new Promise(resolve => server.close(resolve)); });
  const base = "http://127.0.0.1:" + server.address().port;
  const issued = await (await fetch(base + "/v1/pairing/code", { method: "POST", headers: { authorization: "Bearer " + token } })).json();
  const paired = await (await fetch(base + "/v1/pairing/exchange", {
    method: "POST", headers: { origin: "https://showos.example", "content-type": "application/json" },
    body: JSON.stringify({ code: issued.code, deviceName: "read-only test" })
  })).json();
  const planResponse = await fetch(base + "/v1/plan", {
    method: "POST", headers: { authorization: "Bearer " + paired.token, "content-type": "application/json" },
    body: JSON.stringify({ goal: "Read public manual" })
  });
  const plan = await planResponse.json();
  assert.equal(planResponse.status, 200);
  assert.equal(plan.plan.steps[0].toolId, "browser.read");
  const executed = await fetch(base + "/v1/execute-plan", {
    method: "POST", headers: { authorization: "Bearer " + paired.token, "content-type": "application/json" },
    body: JSON.stringify({ plan: plan.plan })
  });
  assert.equal((await executed.json()).status, "succeeded");
  const forbidden = await fetch(base + "/v1/execute-plan", {
    method: "POST", headers: { authorization: "Bearer " + paired.token, "content-type": "application/json" },
    body: JSON.stringify({ plan: { id: "bad-plan", goal: "Try a write", steps: [{ id: "write", toolId: "inventory.reserve", goal: "Reserve", input: {} }] } })
  });
  assert.equal(forbidden.status, 400);
});

test("paired Supabase read scope requires a live user JWT and redacts rows from SQLite", async t => {
  const db = new DatabaseSync(":memory:");
  const store = createSqliteAgentStore({ database: db, path: ":memory:" });
  let observedSession = null;
  const supabaseReadTool = {
    id: "supabase.read", version: "1.0.0", risk: "low", permissions: ["supabase:read"],
    persistResult: false, description: "Read-only SHOW OS operational tables through user RLS",
    execute: async (_input, context) => {
      observedSession = context.supabaseAccessToken;
      return { table: "showos_events", count: 1, rows: [{ id: "event-1", title: "Festival" }] };
    }
  };
  const planner = { plan: async ({ goal }) => ({ id: "supabase-plan", goal, steps: [{ id: "events", toolId: "supabase.read", goal: "Read events", input: { table: "showos_events" } }] }) };
  const server = createBrowserService({
    browser: fakeBrowser(), token, allowedHosts: ["docs.example.org"],
    allowedOrigins: ["https://showos.example"], resolveHost: publicLookup,
    store, planner, supabaseReadTool
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => { store.close(); return new Promise(resolve => server.close(resolve)); });
  const base = "http://127.0.0.1:" + server.address().port;
  const issued = await (await fetch(base + "/v1/pairing/code", { method: "POST", headers: { authorization: "Bearer " + token } })).json();
  const paired = await (await fetch(base + "/v1/pairing/exchange", {
    method: "POST", headers: { origin: "https://showos.example", "content-type": "application/json" },
    body: JSON.stringify({ code: issued.code, deviceName: "SHOW OS panel" })
  })).json();
  assert.deepEqual(paired.scopes, ["browser:read", "supabase:read"]);
  const noSession = await fetch(base + "/v1/plan", {
    method: "POST", headers: { authorization: "Bearer " + paired.token, "content-type": "application/json" },
    body: JSON.stringify({ goal: "Read events" })
  });
  assert.equal(noSession.status, 400);
  const sessionToken = "active-supabase-user-jwt-token-123456";
  const planned = await fetch(base + "/v1/plan", {
    method: "POST", headers: { authorization: "Bearer " + paired.token, "x-showos-session": sessionToken, "content-type": "application/json" },
    body: JSON.stringify({ goal: "Read events" })
  });
  const plan = await planned.json();
  assert.equal(planned.status, 200);
  assert.equal(plan.plan.steps[0].toolId, "supabase.read");
  const executed = await fetch(base + "/v1/execute-plan", {
    method: "POST", headers: { authorization: "Bearer " + paired.token, "x-showos-session": sessionToken, "content-type": "application/json" },
    body: JSON.stringify({ plan: plan.plan })
  });
  const result = await executed.json();
  assert.equal(executed.status, 200);
  assert.equal(result.status, "succeeded");
  assert.equal(observedSession, sessionToken);
  const persisted = store.listTasks().find(task => task.toolId === "supabase.read");
  assert.equal(persisted.result, null);
  assert.equal(persisted.resultRedacted, true);
  assert.equal(JSON.stringify(persisted).includes(sessionToken), false);
});



test("automation management requires its explicit paired scope and only schedules low-risk tools", async t => {
  const db = new DatabaseSync(":memory:");
  const store = createSqliteAgentStore({ database: db, path: ":memory:" });
  const server = createBrowserService({
    browser: fakeBrowser(), token, allowedHosts: ["docs.example.org"],
    allowedOrigins: ["https://showos.example"], resolveHost: publicLookup, store
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => { store.close(); return new Promise(resolve => server.close(resolve)); });
  const base = "http://127.0.0.1:" + server.address().port;
  const issuedResponse = await fetch(base + "/v1/pairing/code", {
    method: "POST",
    headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({ scopes: ["browser:read", "automation:manage"] })
  });
  assert.equal(issuedResponse.status, 201);
  const issued = await issuedResponse.json();
  const exchange = await fetch(base + "/v1/pairing/exchange", {
    method: "POST",
    headers: { origin: "https://showos.example", "content-type": "application/json" },
    body: JSON.stringify({ code: issued.code, deviceName: "Automation panel" })
  });
  assert.equal(exchange.status, 201);
  const paired = await exchange.json();
  assert.deepEqual(paired.scopes, ["browser:read", "automation:manage"]);

  const created = await fetch(base + "/v1/automations", {
    method: "POST",
    headers: { authorization: "Bearer " + paired.token, "content-type": "application/json" },
    body: JSON.stringify({
      id: "manual-watch", goal: "Read the public manufacturer manual",
      toolId: "browser.read", input: { url: "https://docs.example.org/manual" },
      permissions: ["browser:read"], intervalMs: 60000,
      nextRunAt: "2030-01-01T00:00:00.000Z"
    })
  });
  assert.equal(created.status, 201);
  const list = await fetch(base + "/v1/automations", { headers: { authorization: "Bearer " + paired.token } });
  const schedules = (await list.json()).automations;
  assert.equal(list.status, 200);
  assert.equal(schedules.length, 1);
  assert.equal(schedules[0].toolId, "browser.read");

  const paused = await fetch(base + "/v1/automations/manual-watch", {
    method: "PATCH",
    headers: { authorization: "Bearer " + paired.token, "content-type": "application/json" },
    body: JSON.stringify({ enabled: false })
  });
  assert.equal((await paused.json()).automation.enabled, false);
  const removed = await fetch(base + "/v1/automations/manual-watch", {
    method: "DELETE", headers: { authorization: "Bearer " + paired.token }
  });
  assert.equal((await removed.json()).removed, true);

  const unsafe = await fetch(base + "/v1/automations", {
    method: "POST",
    headers: { authorization: "Bearer " + paired.token, "content-type": "application/json" },
    body: JSON.stringify({ id: "bad-tool", goal: "Write data", toolId: "inventory.write", intervalMs: 60000 })
  });
  assert.equal(unsafe.status, 400);
});

test("browser-only paired devices cannot manage scheduled automations", async t => {
  const db = new DatabaseSync(":memory:");
  const store = createSqliteAgentStore({ database: db, path: ":memory:" });
  const server = createBrowserService({
    browser: fakeBrowser(), token, allowedHosts: ["docs.example.org"],
    allowedOrigins: ["https://showos.example"], resolveHost: publicLookup, store
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => { store.close(); return new Promise(resolve => server.close(resolve)); });
  const base = "http://127.0.0.1:" + server.address().port;
  const issued = await (await fetch(base + "/v1/pairing/code", { method: "POST", headers: { authorization: "Bearer " + token } })).json();
  const paired = await (await fetch(base + "/v1/pairing/exchange", {
    method: "POST", headers: { origin: "https://showos.example", "content-type": "application/json" },
    body: JSON.stringify({ code: issued.code, deviceName: "Read-only device" })
  })).json();
  const response = await fetch(base + "/v1/automations", { headers: { authorization: "Bearer " + paired.token } });
  assert.equal(response.status, 403);
});

test("local planner and Ollama summary tool can plan, execute and schedule a read-only workflow", async t => {
  const db = new DatabaseSync(":memory:");
  const store = createSqliteAgentStore({ database: db, path: ":memory:" });
  const plan = {
    id: "local-summary-plan",
    goal: "Summarize the public manufacturer manual",
    steps: [{
      id: "summary-step", toolId: "research.summarize",
      goal: "Read and summarize the official manual",
      input: { url: "https://docs.example.org/manual" }, dependsOn: []
    }]
  };
  const planner = { plan: async ({ tools }) => {
    assert.ok(tools.some(tool => tool.id === "research.summarize"));
    return plan;
  } };
  const summarizer = {
    id: "research.summarize", version: "1.0.0", description: "Local Ollama summary",
    permissions: ["browser:read"], risk: "low",
    execute: async input => ({ sourceUrl: input.url, summary: "Technical summary generated locally." })
  };
  const server = createBrowserService({
    browser: fakeBrowser(), token, allowedHosts: ["docs.example.org"],
    allowedOrigins: ["https://showos.example"], resolveHost: publicLookup,
    store, planner, summarizer
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => { store.close(); return new Promise(resolve => server.close(resolve)); });
  const base = "http://127.0.0.1:" + server.address().port;
  const planned = await fetch(base + "/v1/plan", {
    method: "POST",
    headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({ goal: "Summarize the public manual", context: "https://docs.example.org/manual" })
  });
  assert.equal(planned.status, 200);
  const planBody = await planned.json();
  assert.equal(planBody.plan.steps[0].toolId, "research.summarize");

  const executed = await fetch(base + "/v1/execute-plan", {
    method: "POST",
    headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({ plan: planBody.plan })
  });
  assert.equal(executed.status, 200);
  const execution = await executed.json();
  assert.equal(execution.status, "succeeded");
  const taskId = execution.results[0].taskId;
  const taskResponse = await fetch(base + "/v1/tasks/" + taskId, { headers: { authorization: "Bearer " + token } });
  assert.equal(taskResponse.status, 200);
  assert.match((await taskResponse.json()).task.result.summary, /generated locally/);

  const scheduled = await fetch(base + "/v1/automations", {
    method: "POST",
    headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({
      id: "scheduled-summary", goal: plan.goal, toolId: "agent.workflow.readonly",
      input: { plan: planBody.plan }, permissions: ["browser:read"], intervalMs: 60000,
      nextRunAt: "2030-01-01T00:00:00.000Z"
    })
  });
  assert.equal(scheduled.status, 201);
  const caps = await (await fetch(base + "/v1/capabilities", { headers: { authorization: "Bearer " + token } })).json();
  assert.ok(caps.automation.allowedToolIds.includes("research.summarize"));
});
