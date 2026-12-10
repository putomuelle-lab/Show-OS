import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { createSqliteAgentStore } from "../storage/sqlite-store.mjs";
import { createPairingManager } from "../pairing/pairing-manager.mjs";

test("pairing codes are single-use, short-lived and only token hashes persist", () => {
  const db = new DatabaseSync(":memory:");
  const store = createSqliteAgentStore({ database: db, path: ":memory:" });
  let clock = 1_000_000;
  const pairing = createPairingManager({ store, now: () => clock, codeTtlMs: 1000, deviceTtlMs: 5000 });
  const issued = pairing.issueCode();
  assert.equal(pairing.list().length, 0);
  const device = pairing.exchange({ code: issued.code, deviceName: "FOH laptop" });
  assert.deepEqual(device.scopes, ["browser:read"]);
  assert.ok(pairing.authenticate(device.token));
  assert.throws(() => pairing.exchange({ code: issued.code, deviceName: "second" }), /Invalid or expired/);
  const rawDb = db.prepare("SELECT code_hash,scopes_json FROM agent_pairing_codes").get();
  assert.notEqual(rawDb.code_hash, issued.code);
  assert.deepEqual(JSON.parse(rawDb.scopes_json), ["browser:read"]);
  store.close();
});

test("expired codes and expired or revoked devices cannot authenticate", () => {
  const db = new DatabaseSync(":memory:");
  const store = createSqliteAgentStore({ database: db, path: ":memory:" });
  let clock = 10_000;
  const pairing = createPairingManager({ store, now: () => clock, codeTtlMs: 100, deviceTtlMs: 200 });
  const expiredCode = pairing.issueCode();
  clock += 101;
  assert.throws(() => pairing.exchange({ code: expiredCode.code }), /Invalid or expired/);
  const fresh = pairing.issueCode();
  const device = pairing.exchange({ code: fresh.code, deviceName: "Android" });
  assert.equal(pairing.revoke(device.deviceId), true);
  assert.equal(pairing.authenticate(device.token), null);
  const secondCode = pairing.issueCode();
  const second = pairing.exchange({ code: secondCode.code });
  clock += 201;
  assert.equal(pairing.authenticate(second.token), null);
  store.close();
});

test("pairing can grant only explicitly configured read-only Supabase scope", () => {
  const db = new DatabaseSync(":memory:");
  const store = createSqliteAgentStore({ database: db, path: ":memory:" });
  const pairing = createPairingManager({ store, defaultScopes: ["browser:read", "supabase:read"] });
  const issued = pairing.issueCode();
  const device = pairing.exchange({ code: issued.code, deviceName: "SHOW OS web panel" });
  assert.deepEqual(device.scopes, ["browser:read", "supabase:read"]);
  assert.throws(() => createPairingManager({ store, defaultScopes: ["browser:read", "inventory:write"] }), /Invalid pairing scopes/);
  store.close();
});



test("automation management scope is granted only when explicitly requested at pairing-code issue", () => {
  const db = new DatabaseSync(":memory:");
  const store = createSqliteAgentStore({ database: db, path: ":memory:" });
  const pairing = createPairingManager({ store });
  const issued = pairing.issueCode({ scopes: ["browser:read", "automation:manage"] });
  const device = pairing.exchange({ code: issued.code, deviceName: "Local automation panel" });
  assert.deepEqual(device.scopes, ["browser:read", "automation:manage"]);
  const row = db.prepare("SELECT scopes_json FROM agent_pairing_codes").get();
  assert.deepEqual(JSON.parse(row.scopes_json), ["browser:read", "automation:manage"]);
  assert.throws(() => pairing.issueCode({ scopes: ["inventory:write"] }), /Invalid pairing scopes/);
  store.close();
});
