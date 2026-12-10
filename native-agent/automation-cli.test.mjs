import test from "node:test";
import assert from "node:assert/strict";
import { createAutomationClient } from "./automation-cli.mjs";

test("automation client sends master token only to loopback and uses authenticated API", async () => {
  const calls = [];
  const client = createAutomationClient({
    token: "x".repeat(40),
    fetchImpl: async (url, options) => {
      calls.push({ url: String(url), options });
      return new Response(JSON.stringify({ ok: true }), { status: 201, headers: { "content-type": "application/json" } });
    }
  });
  await client.add({ id: "daily-docs", goal: "Read docs", toolId: "browser.read", input: { url: "https://docs.example.org" }, intervalMs: 86400000 });
  assert.equal(calls[0].url, "http://127.0.0.1:8789/v1/automations");
  assert.equal(calls[0].options.headers.Authorization, "Bearer " + "x".repeat(40));
  assert.equal(calls[0].options.redirect, "error");
  assert.equal(JSON.parse(calls[0].options.body).toolId, "browser.read");
});

test("automation client supports list, pause, resume and delete", async () => {
  const calls = [];
  const client = createAutomationClient({
    token: "x".repeat(40),
    fetchImpl: async (url, options) => {
      calls.push({ url: String(url), options });
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
  });
  await client.list();
  await client.setEnabled("daily-docs", false);
  await client.setEnabled("daily-docs", true);
  await client.remove("daily-docs");
  assert.deepEqual(calls.map(x => x.options.method), ["GET", "PATCH", "PATCH", "DELETE"]);
  assert.deepEqual(JSON.parse(calls[1].options.body), { enabled: false });
  assert.match(calls[3].url, /daily-docs$/);
});

test("automation client rejects remote hosts, HTTPS proxying and write-capable tools", () => {
  const token = "x".repeat(40);
  assert.throws(() => createAutomationClient({ baseUrl: "https://127.0.0.1:8789", token }), /loopback/);
  assert.throws(() => createAutomationClient({ baseUrl: "http://example.org:8789", token }), /loopback/);
  const client = createAutomationClient({ token, fetchImpl: async () => new Response("{}", { status: 200 }) });
  assert.throws(() => client.add({ toolId: "inventory.write" }), /browser.read/);
});

test("automation client rejects missing or weak master token", () => {
  assert.throws(() => createAutomationClient({ token: "short" }), /32 characters/);
});
