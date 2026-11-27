import { createHash } from 'node:crypto'
import { extractTextContent, type ChatMessage } from '../types/openai'
import type {
  AlignmentPlan,
  StoredMessage,
  TurnMessage,
  TurnRole,
} from '../types/shadow'

const MESSAGE_TOKEN_OVERHEAD = 4

export function normalizeMessageContent(content: string): string {
  return content.replace(/\r\n/g, '\n').trim()
}

export function computeContentHash(content: string): string {
  const normalized = normalizeMessageContent(content)
  return createHash('sha256').update(normalized).digest('hex')
}

export function estimateTokens(content: string): number {
  return Math.ceil(content.length / 4) + MESSAGE_TOKEN_OVERHEAD
}

export function buildTurnMessage(role: TurnRole, content: string): TurnMessage {
  return {
    role,
    content,
    contentHash: computeContentHash(content),
    estimatedTokens: estimateTokens(content),
  }
}

export function splitSystemAndTurns(messages: readonly ChatMessage[]): {
  readonly systemMessages: readonly { readonly role: string; readonly content: string }[]
  readonly incomingTurns: readonly TurnMessage[]
} {
  const systemMessages: Array<{ role: string; content: string }> = []
  const incomingTurns: TurnMessage[] = []

  for (const msg of messages) {
    const text = extractTextContent(msg.content)
    if (msg.role === 'user' || msg.role === 'assistant') {
      incomingTurns.push(buildTurnMessage(msg.role, text))
    } else {
      systemMessages.push({ role: msg.role, content: text })
    }
  }

  return { systemMessages, incomingTurns }
}

function isSameTurn(a: TurnMessage, b: TurnMessage): boolean {
  return a.role === b.role && a.contentHash === b.contentHash
}

function isSyntheticPlaceholder(turn: TurnMessage): boolean {
  return turn.role === 'user' && normalizeMessageContent(turn.content) === '.'
}

function findAnchorPosition(
  stored: readonly StoredMessage[],
  incoming: readonly TurnMessage[]
): { readonly storedStart: number; readonly incomingStart: number; readonly usedFallbackWindow: boolean } | null {
  if (stored.length === 0 || incoming.length === 0) {
    return null
  }

  const maxOffset = Math.min(3, incoming.length - 1)
  const maxWindow = Math.min(3, incoming.length)

  // Prefer larger anchor windows across all offsets before falling back to smaller windows
  for (let windowSize = maxWindow; windowSize >= 1; windowSize--) {
    for (let incomingStart = 0; incomingStart <= maxOffset; incomingStart++) {
      const remaining = incoming.length - incomingStart
      if (remaining < windowSize) {
        continue
      }
      if (windowSize === 1 && incomingStart > 1) {
        continue
      }
      if (
        windowSize === 1 &&
        incomingStart === 0 &&
        incoming.length > 1 &&
        incoming[0] &&
        isSyntheticPlaceholder(incoming[0])
      ) {
        continue
      }

      // Search from most recent stored messages backwards
      for (let storedIdx = stored.length - windowSize; storedIdx >= 0; storedIdx--) {
        let allMatch = true
        for (let w = 0; w < windowSize; w++) {
          const sMsg = stored[storedIdx + w]
          const iMsg = incoming[incomingStart + w]
          if (!sMsg || !iMsg || !isSameTurn(sMsg, iMsg)) {
            allMatch = false
            break
          }
        }

        if (allMatch) {
          // If JanitorAI kept a pinned "." placeholder at incoming[0] after truncating history,
          // align starting at incomingStart=1 so "." does not overwrite stored history.
          const firstIncoming = incoming[0]
          if (incomingStart === 1 && storedIdx > 1 && firstIncoming && isSyntheticPlaceholder(firstIncoming)) {
            return {
              storedStart: storedIdx,
              incomingStart: 1,
              usedFallbackWindow: false,
            }
          }

          const alignedStoredStart = storedIdx - incomingStart
          if (alignedStoredStart >= 0) {
            return {
              storedStart: alignedStoredStart,
              incomingStart,
              usedFallbackWindow: incomingStart > 0,
            }
          }
        }
      }
    }
  }

  return null
}

export function planSessionAlignment(
  candidateSessions: ReadonlyArray<{
    readonly subSessionId: string
    readonly messages: readonly StoredMessage[]
  }>,
  incomingTurns: readonly TurnMessage[]
): AlignmentPlan {
  if (incomingTurns.length === 0) {
    return {
      strategy: 'NEW_SESSION',
      matchedSubSessionId: null,
      deactivateFromSeqIndex: null,
      messagesToAppend: [],
      finalHistory: [],
    }
  }

  for (const candidate of candidateSessions) {
    const stored = candidate.messages
    const anchor = findAnchorPosition(stored, incomingTurns)
    if (!anchor) {
      continue
    }

    let s = anchor.storedStart
    let i = anchor.usedFallbackWindow ? 0 : anchor.incomingStart
    while (s < stored.length && i < incomingTurns.length) {
      const sMsg = stored[s]
      const iMsg = incomingTurns[i]
      if (!sMsg || !iMsg || !isSameTurn(sMsg, iMsg)) {
        break
      }
      s += 1
      i += 1
    }

    const hasDivergenceInStored = s < stored.length
    const deactivateFromSeqIndex = hasDivergenceInStored ? (stored[s]?.seqIndex ?? null) : null
    const messagesToAppend = incomingTurns.slice(i)
    const preservedPrefix = stored.slice(0, s)
    const finalHistory = [...preservedPrefix, ...messagesToAppend]

    let strategy: AlignmentPlan['strategy'] = 'EXACT_SYNC'
    if (anchor.usedFallbackWindow) {
      strategy = 'MULTI_ANCHOR_RECOVERED'
    } else if (anchor.storedStart > 0) {
      strategy = 'TRUNCATED_SYNC'
    }

    return {
      strategy,
      matchedSubSessionId: candidate.subSessionId,
      deactivateFromSeqIndex,
      messagesToAppend,
      finalHistory,
    }
  }

  return {
    strategy: 'NEW_SESSION',
    matchedSubSessionId: null,
    deactivateFromSeqIndex: null,
    messagesToAppend: incomingTurns,
    finalHistory: incomingTurns,
  }
}
