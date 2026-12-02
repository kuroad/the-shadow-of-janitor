import { Database } from 'bun:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

export function createDatabase(dbPath: string): Database {
  if (dbPath !== ':memory:') {
    mkdirSync(dirname(dbPath), { recursive: true })
  }

  const db = new Database(dbPath)
  db.exec('PRAGMA journal_mode = WAL;')
  db.exec('PRAGMA foreign_keys = ON;')

  db.exec(`
    CREATE TABLE IF NOT EXISTS sub_sessions (
      id TEXT PRIMARY KEY,
      namespace_hash TEXT NOT NULL,
      session_label TEXT,
      eviction_start_index INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sub_sessions_namespace
      ON sub_sessions(namespace_hash, updated_at DESC);

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sub_session_id TEXT NOT NULL,
      seq_index INTEGER NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      content_hash TEXT NOT NULL,
      estimated_tokens INTEGER NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (sub_session_id) REFERENCES sub_sessions(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_messages_session_active
      ON messages(sub_session_id, is_active, seq_index);
  `)

  // Safe migration for existing databases created before session_label existed
  const columns = db
    .query<{ name: string }, []>(`PRAGMA table_info(sub_sessions)`)
    .all()
  if (!columns.some((col) => col.name === 'session_label')) {
    db.exec(`ALTER TABLE sub_sessions ADD COLUMN session_label TEXT;`)
  }

  return db
}
