import type { Database } from 'bun:sqlite'
import { buildTurnMessage } from '../services/alignment.service'
import type { StoredMessage, TurnRole } from '../types/shadow'

export interface OverviewStats {
  readonly totalSessions: number
  readonly totalActiveMessages: number
  readonly totalInactiveMessages: number
  readonly totalActiveTokens: number
}

export interface SessionSummary {
  readonly id: string
  readonly sessionLabel: string | null
  readonly namespacePrefix: string
  readonly evictionStartIndex: number
  readonly activeCount: number
  readonly inactiveCount: number
  readonly activeTokens: number
  readonly createdAt: number
  readonly updatedAt: number
}

interface SessionSummaryRow {
  id: string
  namespace_hash: string
  session_label: string | null
  eviction_start_index: number
  created_at: number
  updated_at: number
  active_count: number
  inactive_count: number
  active_tokens: number
}

interface MessageRow {
  id: number
  sub_session_id: string
  seq_index: number
  role: string
  content: string
  content_hash: string
  estimated_tokens: number
  is_active: number
  created_at: number
}

function mapMessage(row: MessageRow): StoredMessage {
  return {
    id: row.id,
    subSessionId: row.sub_session_id,
    seqIndex: row.seq_index,
    role: row.role as TurnRole,
    content: row.content,
    contentHash: row.content_hash,
    estimatedTokens: row.estimated_tokens,
    isActive: row.is_active === 1,
    createdAt: row.created_at,
  }
}

export class SqliteDashboardRepository {
  constructor(private readonly db: Database) {}

  getOverviewStats(): OverviewStats {
    const sessRow = this.db
      .query<{ cnt: number }, []>(`SELECT COUNT(*) as cnt FROM sub_sessions`)
      .get()
    const msgRow = this.db
      .query<
        { active_cnt: number | null; inactive_cnt: number | null; active_tok: number | null },
        []
      >(
        `SELECT
           SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_cnt,
           SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) as inactive_cnt,
           SUM(CASE WHEN is_active = 1 THEN estimated_tokens ELSE 0 END) as active_tok
         FROM messages`
      )
      .get()

    return {
      totalSessions: sessRow?.cnt ?? 0,
      totalActiveMessages: msgRow?.active_cnt ?? 0,
      totalInactiveMessages: msgRow?.inactive_cnt ?? 0,
      totalActiveTokens: msgRow?.active_tok ?? 0,
    }
  }

  listSessionSummaries(): SessionSummary[] {
    const rows = this.db
      .query<SessionSummaryRow, []>(
        `SELECT
           s.id,
           s.namespace_hash,
           s.session_label,
           s.eviction_start_index,
           s.created_at,
           s.updated_at,
           COALESCE(SUM(CASE WHEN m.is_active = 1 THEN 1 ELSE 0 END), 0) as active_count,
           COALESCE(SUM(CASE WHEN m.is_active = 0 THEN 1 ELSE 0 END), 0) as inactive_count,
           COALESCE(SUM(CASE WHEN m.is_active = 1 THEN m.estimated_tokens ELSE 0 END), 0) as active_tokens
         FROM sub_sessions s
         LEFT JOIN messages m ON m.sub_session_id = s.id
         GROUP BY s.id
         ORDER BY s.updated_at DESC`
      )
      .all()

    return rows.map((row) => ({
      id: row.id,
      sessionLabel: row.session_label,
      namespacePrefix: row.namespace_hash.slice(0, 12),
      evictionStartIndex: row.eviction_start_index,
      activeCount: row.active_count,
      inactiveCount: row.inactive_count,
      activeTokens: row.active_tokens,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }))
  }

  getSessionExists(subSessionId: string): boolean {
    const row = this.db
      .query<{ id: string }, [string]>(`SELECT id FROM sub_sessions WHERE id = ?`)
      .get(subSessionId)
    return Boolean(row)
  }

  listMessages(subSessionId: string, includeInactive: boolean): StoredMessage[] {
    const sql = includeInactive
      ? `SELECT id, sub_session_id, seq_index, role, content, content_hash, estimated_tokens, is_active, created_at
         FROM messages WHERE sub_session_id = ? ORDER BY seq_index ASC, id ASC`
      : `SELECT id, sub_session_id, seq_index, role, content, content_hash, estimated_tokens, is_active, created_at
         FROM messages WHERE sub_session_id = ? AND is_active = 1 ORDER BY seq_index ASC, id ASC`
    return this.db.query<MessageRow, [string]>(sql).all(subSessionId).map(mapMessage)
  }

  restoreMessage(subSessionId: string, messageId: number): boolean {
    const tx = this.db.transaction(() => {
      const target = this.db
        .query<{ id: number; seq_index: number }, [number, string]>(
          `SELECT id, seq_index FROM messages WHERE id = ? AND sub_session_id = ?`
        )
        .get(messageId, subSessionId)

      if (!target) {
        return false
      }

      this.db
        .query(
          `UPDATE messages SET is_active = 0 WHERE sub_session_id = ? AND seq_index = ?`
        )
        .run(subSessionId, target.seq_index)

      this.db
        .query(`UPDATE messages SET is_active = 1 WHERE id = ? AND sub_session_id = ?`)
        .run(messageId, subSessionId)

      this.db
        .query(`UPDATE sub_sessions SET updated_at = ? WHERE id = ?`)
        .run(Date.now(), subSessionId)

      return true
    })

    return tx()
  }

  deleteSession(subSessionId: string): boolean {
    const res = this.db
      .query(`DELETE FROM sub_sessions WHERE id = ?`)
      .run(subSessionId)
    return res.changes > 0
  }

  seedDemoSession(): string {
    const id = crypto.randomUUID()
    const now = Date.now()
    const namespaceHash = 'demo-shadow-of-janitor-namespace-hash-0001'

    const tx = this.db.transaction(() => {
      this.db
        .query(
          `INSERT INTO sub_sessions (id, namespace_hash, session_label, eviction_start_index, created_at, updated_at)
           VALUES (?, ?, ?, 0, ?, ?)`
        )
        .run(id, namespaceHash, 'miyuki-demo', now - 600000, now)

      const sampleTurns: Array<{ seq: number; role: TurnRole; content: string; active: number }> = [
        {
          seq: 0,
          role: 'assistant',
          content: 'Welcome to Sapporo Station. Snow falls softly tonight—what brings you here?',
          active: 1,
        },
        {
          seq: 1,
          role: 'user',
          content: 'I am looking for the old archives beneath the east wing.',
          active: 1,
        },
        {
          seq: 2,
          role: 'assistant',
          content: '(Previous Swipe) I do not know anything about those archives, sorry.',
          active: 0,
        },
        {
          seq: 2,
          role: 'assistant',
          content: 'The underground archives? Follow me quietly through the east corridor before the guards notice.',
          active: 1,
        },
        {
          seq: 3,
          role: 'user',
          content: 'Got it, I am right behind you.',
          active: 1,
        },
      ]

      const insertStmt = this.db.query(
        `INSERT INTO messages (
           sub_session_id, seq_index, role, content, content_hash,
           estimated_tokens, is_active, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )

      sampleTurns.forEach((item, idx) => {
        const turn = buildTurnMessage(item.role, item.content)
        insertStmt.run(
          id,
          item.seq,
          turn.role,
          turn.content,
          turn.contentHash,
          turn.estimatedTokens,
          item.active,
          now - (sampleTurns.length - idx) * 60000
        )
      })
    })

    tx()
    return id
  }
}
