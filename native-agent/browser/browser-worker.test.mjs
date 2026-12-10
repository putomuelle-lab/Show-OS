import test from "node:test";
import assert from "node:assert/strict";
import { validateBrowserTarget, runReadOnlyBrowserTask } from "./browser-worker.mjs";

const publicLookup = async () => [{ address: "93.184.216.34", family: 4 }];

test("accepts explicitly allowlisted public domain", async () => {
  const url = await validateBrowserTarget("https://docs.example.org/guide", {
    allowedHosts: ["docs.example.org"], resolveHost: publicLookup
  });
  assert.equal(url.hostname, "docs.example.org");
});

test("rejects local hosts, IP literals, credentials and unlisted hosts", async () => {
  await assert.rejects(validateBrowserTarget("http://127.0.0.1", { allowedHosts: ["127.0.0.1"] }), /local|IP/i);
  await assert.rejects(validateBrowserTarget("https://user:pass@docs.example.org", { allowedHosts: ["docs.example.org"], resolveHost: publicLookup }), /credenciales/);
  await assert.rejects(validateBrowserTarget("https://evil.example.net", { allowedHosts: ["docs.example.org"], resolveHost: publicLookup }), /lista autorizada/);
});

test("rejects DNS answers resolving to private address", async () => {
  await assert.rejects(validateBrowserTarget("https://docs.example.org", {
    allowedHosts: ["docs.example.org"],
    resolveHost: async () => [{ address: "10.0.0.12", family: 4 }]
  }), /privado/);
});

test("runs a read-only browser task and always closes context", async () => {
  let closed = false, routed, gotoUrl;
  const page = {
    route: async (_pattern, handler) => { routed = handler; },
    goto: async url => { gotoUrl = url; },
    title: async () => "Manual técnico",
    url: () => "https://docs.example.org/manual",
    locator: () => ({ innerText: async () => "Contenido de consulta" })
  };
  const context = { newPage: async () => page, close: async () => { closed = true; } };
  const browser = { newContext: async options => {
    assert.equal(options.acceptDownloads, false);
    assert.equal(options.serviceWorkers, "block");
    return context;
  }};
  const result = await runReadOnlyBrowserTask({
    browser, url: "https://docs.example.org/manual", allowedHosts: ["docs.example.org"],
    resolveHost: publicLookup
  });
  assert.equal(gotoUrl, "https://docs.example.org/manual");
  assert.equal(result.text, "Contenido de consulta");
  assert.equal(result.mode, "read_only");
  assert.equal(closed, true);
  assert.equal(typeof routed, "function");
});

test("rejects carrier-grade NAT and documentation/reserved IPv4 ranges", async () => {
  for (const address of ["100.64.0.1", "192.0.2.1", "198.51.100.10", "203.0.113.8", "250.1.1.1"]) {
    await assert.rejects(validateBrowserTarget("https://docs.example.org", {
      allowedHosts: ["docs.example.org"],
      resolveHost: async () => [{ address, family: 4 }]
    }), /privado/);
  }
});
