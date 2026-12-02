export type TurnRole = 'user' | 'assistant'

export interface AuthContext {
  readonly namespaceHash: string
  readonly sessionLabel: string
  readonly upstreamApiKey: string
  readonly mode: 'virtual' | 'compound'
}

export interface SubSession {
  readonly id: string
  readonly namespaceHash: string
  readonly sessionLabel: string | null
  readonly evictionStartIndex: number
  readonly createdAt: number
  readonly updatedAt: number
}

export interface TurnMessage {
  readonly role: TurnRole
  readonly content: string
  readonly contentHash: string
  readonly estimatedTokens: number
}

export interface StoredMessage extends TurnMessage {
  readonly id: number
  readonly subSessionId: string
  readonly seqIndex: number
  readonly isActive: boolean
  readonly createdAt: number
}

export type AlignmentStrategy =
  | 'NEW_SESSION'
  | 'EXACT_SYNC'
  | 'TRUNCATED_SYNC'
  | 'MULTI_ANCHOR_RECOVERED'

export interface AlignmentPlan {
  readonly strategy: AlignmentStrategy
  readonly matchedSubSessionId: string | null
  readonly deactivateFromSeqIndex: number | null
  readonly messagesToAppend: readonly TurnMessage[]
  readonly finalHistory: readonly TurnMessage[]
}

export interface BudgetedContext {
  readonly messages: readonly { readonly role: string; readonly content: string }[]
  readonly totalEstimatedTokens: number
  readonly evictedCount: number
  readonly nextStartIndex: number
}
