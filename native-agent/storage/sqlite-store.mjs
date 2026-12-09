import { DatabaseSync } from "node:sqlite";
import { mkdirSync, chmodSync } from "node:fs";
import { dirname } from "node:path";

/** Local-only SQLite persistence for tasks and audit events. Never store credentials here. */
export function createSqliteAgentStore({ path = "./data/showos-agent.sqlite", database = null } = {}) {
  if (!database && path !== ":memory:") mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = database || new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = FULL;
    CREATE TABLE IF NOT EXISTS agent_tasks (
      id TEXT PRIMARY KEY,
      task_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS agent_audit (
      seq INTEGER PRIMARY KEY AUTOINCREMENT,
      event_json TEXT NOT NULL
    );
  `);
  if (path !== ":memory:" && !database) {
    try { chmodSync(path, 0o600); } catch {}
  }
  const listTasksStmt = db.prepare("SELECT task_json FROM agent_tasks ORDER BY updated_at");
  const saveTaskStmt = db.prepare("INSERT INTO agent_tasks(id,task_json,updated_at) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET task_json=excluded.task_json,updated_at=excluded.updated_at");
  const listAuditStmt = db.prepare("SELECT event_json FROM agent_audit ORDER BY seq");
  const appendAuditStmt = db.prepare("INSERT INTO agent_audit(event_json) VALUES(?)");
  return Object.freeze({
    listTasks: () => listTasksStmt.all().map(row => JSON.parse(row.task_json)),
    listAudit: () => listAuditStmt.all().map(row => JSON.parse(row.event_json)),
    saveTask: task => saveTaskStmt.run(task.id, JSON.stringify(task), new Date().toISOString()),
    appendAudit: event => appendAuditStmt.run(JSON.stringify(event)),
    close: () => db.close()
  });
}
