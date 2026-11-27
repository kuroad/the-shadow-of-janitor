import type { BudgetedContext, TurnMessage } from '../types/shadow'
import { estimateTokens } from './alignment.service'

export interface BudgetInput {
  readonly systemMessages: readonly { readonly role: string; readonly content: string }[]
  readonly history: readonly TurnMessage[]
  readonly modelMaxContext: number
  readonly requestedMaxTokens?: number
  readonly evictionBlockTokens: number
  readonly safetyMarginTokens: number
  readonly previousStartIndex?: number
}

export function assembleBudgetedContext(input: BudgetInput): BudgetedContext {
  const outputReserve = input.requestedMaxTokens ?? 4096
  const inputBudget = Math.max(
    0,
    input.modelMaxContext - outputReserve - input.safetyMarginTokens
  )

  const systemTokens = input.systemMessages.reduce(
    (sum, msg) => sum + estimateTokens(msg.content),
    0
  )
  const historyBudget = Math.max(0, inputBudget - systemTokens)

  // Clamp previousStartIndex in case history was shortened by edit/swipe
  let startIndex = Math.min(
    Math.max(0, input.previousStartIndex ?? 0),
    Math.max(0, input.history.length - 1)
  )

  let activeSlice = input.history.slice(startIndex)
  let remainingTokens = activeSlice.reduce((sum, msg) => sum + msg.estimatedTokens, 0)

  if (remainingTokens <= historyBudget) {
    return {
      messages: [
        ...input.systemMessages,
        ...activeSlice.map((m) => ({ role: m.role, content: m.content })),
      ],
      totalEstimatedTokens: systemTokens + remainingTokens,
      evictedCount: startIndex,
      nextStartIndex: startIndex,
    }
  }

  // Block-aligned FIFO eviction: target leaving extra headroom (evictionBlockTokens)
  // so subsequent turns keep the exact same prefix and maximize DeepSeek cache hits.
  const targetHistoryTokens = Math.max(0, historyBudget - input.evictionBlockTokens)

  while (startIndex < input.history.length - 1 && remainingTokens > targetHistoryTokens) {
    const oldest = input.history[startIndex]
    if (!oldest) break
    remainingTokens -= oldest.estimatedTokens
    startIndex += 1
  }

  // Guarantee we at least fit inside historyBudget even if evictionBlockTokens was 0
  while (startIndex < input.history.length - 1 && remainingTokens > historyBudget) {
    const oldest = input.history[startIndex]
    if (!oldest) break
    remainingTokens -= oldest.estimatedTokens
    startIndex += 1
  }

  const keptHistory = input.history.slice(startIndex)
  return {
    messages: [
      ...input.systemMessages,
      ...keptHistory.map((m) => ({ role: m.role, content: m.content })),
    ],
    totalEstimatedTokens: systemTokens + remainingTokens,
    evictedCount: startIndex,
    nextStartIndex: startIndex,
  }
}
