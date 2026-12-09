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
