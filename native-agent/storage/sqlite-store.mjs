import { DatabaseSync } from "node:sqlite";
import { mkdirSync, chmodSync } from "node:fs";
import { dirname } from "node:path";

/** Local-only SQLite persistence. Never store raw credentials, pairing codes or device tokens. */
export function createSqliteAgentStore({ path = "./data/showos-agent.sqlite", database = null } = {}) {
  if (!database && path !== ":memory:") mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = database || new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = FULL;
    CREATE TABLE IF NOT EXISTS agent_tasks (id TEXT PRIMARY KEY, task_json TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS agent_audit (seq INTEGER PRIMARY KEY AUTOINCREMENT, event_json TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS agent_schedules (id TEXT PRIMARY KEY, schedule_json TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS agent_pairing_codes (
      code_hash TEXT PRIMARY KEY, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, consumed_at INTEGER,
      scopes_json TEXT NOT NULL DEFAULT '["browser:read"]'
    );
    CREATE TABLE IF NOT EXISTS agent_devices (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE,
      scopes_json TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, revoked_at INTEGER
    );
  `);
  const pairingColumns = db.prepare("PRAGMA table_info(agent_pairing_codes)").all().map(row => row.name);
  if (!pairingColumns.includes("scopes_json")) {
    db.exec(`ALTER TABLE agent_pairing_codes ADD COLUMN scopes_json TEXT NOT NULL DEFAULT '["browser:read"]'`);
  }
  if (path !== ":memory:" && !database) { try { chmodSync(path, 0o600); } catch {} }
  const listTasksStmt = db.prepare("SELECT task_json FROM agent_tasks ORDER BY updated_at");
  const saveTaskStmt = db.prepare("INSERT INTO agent_tasks(id,task_json,updated_at) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET task_json=excluded.task_json,updated_at=excluded.updated_at");
  const listAuditStmt = db.prepare("SELECT event_json FROM agent_audit ORDER BY seq");
  const appendAuditStmt = db.prepare("INSERT INTO agent_audit(event_json) VALUES(?)");
  const listSchedulesStmt = db.prepare("SELECT schedule_json FROM agent_schedules ORDER BY updated_at");
  const saveScheduleStmt = db.prepare("INSERT INTO agent_schedules(id,schedule_json,updated_at) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET schedule_json=excluded.schedule_json,updated_at=excluded.updated_at");
  const deleteScheduleStmt = db.prepare("DELETE FROM agent_schedules WHERE id=?");
  const issueCodeStmt = db.prepare("INSERT INTO agent_pairing_codes(code_hash,created_at,expires_at,scopes_json) VALUES(?,?,?,?)");
  const getCodeScopesStmt = db.prepare("SELECT scopes_json FROM agent_pairing_codes WHERE code_hash=? AND consumed_at IS NULL AND expires_at>?");
  const consumeCodeStmt = db.prepare("UPDATE agent_pairing_codes SET consumed_at=? WHERE code_hash=? AND consumed_at IS NULL AND expires_at>?");
  const saveDeviceStmt = db.prepare("INSERT INTO agent_devices(id,name,token_hash,scopes_json,created_at,expires_at) VALUES(?,?,?,?,?,?)");
  const getDeviceStmt = db.prepare("SELECT * FROM agent_devices WHERE token_hash=?");
  const listDevicesStmt = db.prepare("SELECT * FROM agent_devices ORDER BY created_at DESC");
  const revokeDeviceStmt = db.prepare("UPDATE agent_devices SET revoked_at=? WHERE id=? AND revoked_at IS NULL");
  const mapDevice = row => row && ({
    id: row.id, name: row.name, tokenHash: row.token_hash, scopes: JSON.parse(row.scopes_json),
    createdAt: row.created_at, expiresAt: row.expires_at, revokedAt: row.revoked_at
  });
  return Object.freeze({
    listTasks: () => listTasksStmt.all().map(row => JSON.parse(row.task_json)),
    saveTask: task => saveTaskStmt.run(task.id, JSON.stringify(task), new Date().toISOString()),
    listAudit: () => listAuditStmt.all().map(row => JSON.parse(row.event_json)),
    appendAudit: event => appendAuditStmt.run(JSON.stringify(event)),
    listSchedules: () => listSchedulesStmt.all().map(row => JSON.parse(row.schedule_json)),
    saveSchedule: schedule => saveScheduleStmt.run(schedule.id, JSON.stringify(schedule), new Date().toISOString()),
    deleteSchedule: id => deleteScheduleStmt.run(id).changes === 1,
    issuePairingCode: code => issueCodeStmt.run(code.codeHash, code.createdAt, code.expiresAt, JSON.stringify(code.scopes || ["browser:read"])),
    consumePairingCode: ({ codeHash, now }) => {
      const row = getCodeScopesStmt.get(codeHash, now);
      if (!row) return null;
      if (consumeCodeStmt.run(now, codeHash, now).changes !== 1) return null;
      try { return JSON.parse(row.scopes_json); } catch { return ["browser:read"]; }
    },
    saveDevice: device => saveDeviceStmt.run(device.id, device.name, device.tokenHash, JSON.stringify(device.scopes), device.createdAt, device.expiresAt),
    getDeviceByTokenHash: tokenHash => mapDevice(getDeviceStmt.get(tokenHash)),
    listDevices: () => listDevicesStmt.all().map(mapDevice),
    revokeDevice: ({ id, revokedAt }) => revokeDeviceStmt.run(revokedAt, id).changes === 1,
    close: () => db.close()
  });
}
