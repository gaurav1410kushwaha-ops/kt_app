import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdirSync } from 'node:fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = join(__dirname, '..', 'data');
mkdirSync(dataDir, { recursive: true });

export const DB_PATH = process.env.TOKENOPS_DB || join(dataDir, 'tokenops.db');

export const db = new DatabaseSync(DB_PATH);

// Pragmas for a small local analytical workload.
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function migrate() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS events (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      ts             TEXT    NOT NULL,            -- ISO timestamp of the call
      team           TEXT    NOT NULL,
      app            TEXT    NOT NULL,
      environment    TEXT    NOT NULL DEFAULT 'prod',
      "user"         TEXT,
      model          TEXT    NOT NULL,
      task_type      TEXT    NOT NULL DEFAULT 'general',
      prompt_tokens  INTEGER NOT NULL DEFAULT 0,
      completion_tokens INTEGER NOT NULL DEFAULT 0,
      cached_tokens  INTEGER NOT NULL DEFAULT 0,  -- prompt tokens served from cache
      latency_ms     INTEGER NOT NULL DEFAULT 0,
      cost_usd       REAL    NOT NULL DEFAULT 0,
      cached         INTEGER NOT NULL DEFAULT 0,  -- 1 if whole response was a cache hit
      success        INTEGER NOT NULL DEFAULT 1
    );
    CREATE INDEX IF NOT EXISTS idx_events_ts ON events(ts);
    CREATE INDEX IF NOT EXISTS idx_events_team ON events(team);
    CREATE INDEX IF NOT EXISTS idx_events_model ON events(model);
    CREATE INDEX IF NOT EXISTS idx_events_app ON events(app);

    CREATE TABLE IF NOT EXISTS budgets (
      team          TEXT PRIMARY KEY,
      monthly_usd   REAL NOT NULL,
      alert_pct     REAL NOT NULL DEFAULT 0.8
    );

    CREATE TABLE IF NOT EXISTS policies (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT NOT NULL,
      category    TEXT NOT NULL,      -- usage | privacy | safety | rate-limit | access
      severity    TEXT NOT NULL,      -- info | warn | block
      description TEXT NOT NULL,
      enabled     INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS routing_rules (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      task_type    TEXT NOT NULL,
      target_model TEXT NOT NULL,
      rationale    TEXT NOT NULL,
      priority     INTEGER NOT NULL DEFAULT 100
    );
  `);
}

export function resetData() {
  db.exec('DELETE FROM events; DELETE FROM budgets; DELETE FROM policies; DELETE FROM routing_rules;');
}
