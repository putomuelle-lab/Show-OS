import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { createSqliteAgentStore } from "./sqlite-store.mjs";
import { createAgentRuntime } from "../core/agent-core.mjs";

test("persists tasks and audit events across runtime instances", async () => {
  const db = new DatabaseSync(":memory:");
  const store = createSqliteAgentStore({ database: db, path: ":memory:" });
  const agent = createAgentRuntime({ actor: "tester", authorize: () => true, store });
  agent.registerTool({ id: "read", permissions: ["browser:read"], execute: async () => ({ ok: true }) });
  const task = agent.createTask({ goal: "read docs", toolId: "read" });
  const result = await agent.approveAndRun(task.id);
  assert.equal(result.status, "succeeded");
  const restored = createAgentRuntime({ actor: "tester", store });
  assert.equal(restored.getTask(task.id).status, "succeeded");
  assert.ok(restored.getAuditLog().some(event => event.type === "task.succeeded"));
  store.close();
});

test("cancel aborts a running tool and keeps terminal cancelled status", async () => {
  const db = new DatabaseSync(":memory:");
  const store = createSqliteAgentStore({ database: db, path: ":memory:" });
  const agent = createAgentRuntime({ actor: "tester", authorize: () => true, store });
  agent.registerTool({ id: "wait", permissions: [], execute: (_input, { signal }) => new Promise((resolve, reject) => {
    signal.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
  }) });
  const task = agent.createTask({ goal: "wait", toolId: "wait" });
  const running = agent.approveAndRun(task.id);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(agent.cancelTask(task.id), true);
  assert.equal((await running).status, "cancelled");
  assert.equal(agent.getTask(task.id).status, "cancelled");
  store.close();
});

test("migrates existing pairing-code tables without losing existing rows", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE agent_pairing_codes (code_hash TEXT PRIMARY KEY, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, consumed_at INTEGER)");
  db.prepare("INSERT INTO agent_pairing_codes(code_hash,created_at,expires_at) VALUES(?,?,?)").run("legacy-hash", 100, 200);
  const store = createSqliteAgentStore({ database: db, path: ":memory:" });
  const columns = db.prepare("PRAGMA table_info(agent_pairing_codes)").all().map(row => row.name);
  assert.ok(columns.includes("scopes_json"));
  const row = db.prepare("SELECT scopes_json FROM agent_pairing_codes WHERE code_hash=?").get("legacy-hash");
  assert.deepEqual(JSON.parse(row.scopes_json), ["browser:read"]);
  store.close();
});
