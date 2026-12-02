import type { Database } from 'bun:sqlite'
import type { SubSession } from '../types/shadow'

export interface SessionRepository {
  findByNamespaceHash(namespaceHash: string): SubSession[]
  create(namespaceHash: string, sessionLabel?: string): SubSession
  touchUpdatedAt(subSessionId: string, sessionLabel?: string): void
  updateEvictionStartIndex(subSessionId: string, startIndex: number): void
}

interface SubSessionRow {
  id: string
  namespace_hash: string
  session_label: string | null
  eviction_start_index: number
  created_at: number
  updated_at: number
}

function mapRow(row: SubSessionRow): SubSession {
  return {
    id: row.id,
    namespaceHash: row.namespace_hash,
    sessionLabel: row.session_label,
    evictionStartIndex: row.eviction_start_index,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export class SqliteSessionRepository implements SessionRepository {
  constructor(private readonly db: Database) {}

  findByNamespaceHash(namespaceHash: string): SubSession[] {
    const stmt = this.db.query<SubSessionRow, [string]>(
      `SELECT id, namespace_hash, session_label, eviction_start_index, created_at, updated_at
       FROM sub_sessions
       WHERE namespace_hash = ?
       ORDER BY updated_at DESC`
    )
    return stmt.all(namespaceHash).map(mapRow)
  }

  create(namespaceHash: string, sessionLabel?: string): SubSession {
    const id = crypto.randomUUID()
    const now = Date.now()
    const label = sessionLabel ?? null
    this.db
      .query(
        `INSERT INTO sub_sessions (id, namespace_hash, session_label, eviction_start_index, created_at, updated_at)
         VALUES (?, ?, ?, 0, ?, ?)`
      )
      .run(id, namespaceHash, label, now, now)

    return {
      id,
      namespaceHash,
      sessionLabel: label,
      evictionStartIndex: 0,
      createdAt: now,
      updatedAt: now,
    }
  }

  touchUpdatedAt(subSessionId: string, sessionLabel?: string): void {
    if (sessionLabel) {
      this.db
        .query(
          `UPDATE sub_sessions
           SET updated_at = ?, session_label = COALESCE(session_label, ?)
           WHERE id = ?`
        )
        .run(Date.now(), sessionLabel, subSessionId)
      return
    }
    this.db
      .query(`UPDATE sub_sessions SET updated_at = ? WHERE id = ?`)
      .run(Date.now(), subSessionId)
  }

  updateEvictionStartIndex(subSessionId: string, startIndex: number): void {
    this.db
      .query(`UPDATE sub_sessions SET eviction_start_index = ? WHERE id = ?`)
      .run(startIndex, subSessionId)
  }
}
