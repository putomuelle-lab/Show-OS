import test from "node:test";
import assert from "node:assert/strict";
import { createBrowserService } from "./browser-service.mjs";
const token = "test-token-with-more-than-thirty-two-characters";
test("browser service requires auth and only exposes read endpoint", async t => {
  const browser = { newContext: async () => { throw new Error("should not be called"); } };
  const server = createBrowserService({ browser, token, allowedHosts: ["docs.example.org"] });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = "http://127.0.0.1:" + server.address().port;
  const denied = await fetch(base + "/v1/read", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: "https://docs.example.org" }) });
  assert.equal(denied.status, 401);
  const missing = await fetch(base + "/v1/read", { method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" }, body: JSON.stringify({}) });
  assert.equal(missing.status, 400);
  const health = await fetch(base + "/health");
  assert.equal(health.status, 200);
});
test("browser service rejects missing allowlist or weak token", () => {
  const browser = {};
  assert.throws(() => createBrowserService({ browser, token: "short", allowedHosts: ["docs.example.org"] }), /32 characters/);
  assert.throws(() => createBrowserService({ browser, token, allowedHosts: [] }), /allowlist/);
});
