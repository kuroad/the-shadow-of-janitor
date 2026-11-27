import type { Database } from 'bun:sqlite'
import type { StoredMessage, TurnMessage, TurnRole } from '../types/shadow'

export interface MessageRepository {
  findActiveBySessionId(subSessionId: string): StoredMessage[]
  syncTurns(
    subSessionId: string,
    deactivateFromSeqIndex: number | null,
    messagesToAppend: readonly TurnMessage[]
  ): StoredMessage[]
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

function mapRow(row: MessageRow): StoredMessage {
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

export class SqliteMessageRepository implements MessageRepository {
  constructor(private readonly db: Database) {}

  findActiveBySessionId(subSessionId: string): StoredMessage[] {
    const stmt = this.db.query<MessageRow, [string]>(
      `SELECT id, sub_session_id, seq_index, role, content, content_hash,
              estimated_tokens, is_active, created_at
       FROM messages
       WHERE sub_session_id = ? AND is_active = 1
       ORDER BY seq_index ASC, id ASC`
    )
    return stmt.all(subSessionId).map(mapRow)
  }

  syncTurns(
    subSessionId: string,
    deactivateFromSeqIndex: number | null,
    messagesToAppend: readonly TurnMessage[]
  ): StoredMessage[] {
    const runTx = this.db.transaction(() => {
      if (deactivateFromSeqIndex !== null) {
        this.db
          .query(
            `UPDATE messages
             SET is_active = 0
             WHERE sub_session_id = ? AND is_active = 1 AND seq_index >= ?`
          )
          .run(subSessionId, deactivateFromSeqIndex)
      }

      const maxSeqRow = this.db
        .query<{ max_seq: number | null }, [string]>(
          `SELECT MAX(seq_index) as max_seq
           FROM messages
           WHERE sub_session_id = ? AND is_active = 1`
        )
        .get(subSessionId)

      let nextSeq = maxSeqRow?.max_seq !== null && maxSeqRow?.max_seq !== undefined
        ? maxSeqRow.max_seq + 1
        : 0

      const insertStmt = this.db.query(
        `INSERT INTO messages (
           sub_session_id, seq_index, role, content, content_hash,
           estimated_tokens, is_active, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, 1, ?)`
      )

      const now = Date.now()
      for (const msg of messagesToAppend) {
        insertStmt.run(
          subSessionId,
          nextSeq,
          msg.role,
          msg.content,
          msg.contentHash,
          msg.estimatedTokens,
          now
        )
        nextSeq += 1
      }

      return this.findActiveBySessionId(subSessionId)
    })

    return runTx()
  }
}
