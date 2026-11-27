import { describe, expect, it } from 'bun:test'
import { buildTurnMessage } from '../../src/services/alignment.service'
import { assembleBudgetedContext } from '../../src/services/context-budget.service'

describe('context-budget.service - cache-friendly block-aligned eviction', () => {
  it('keeps all system and history messages intact when within MODEL_MAX_CONTEXT', () => {
    const system = [{ role: 'system', content: 'You are Elena.' }]
    const history = [
      buildTurnMessage('assistant', 'Hello!'),
      buildTurnMessage('user', 'Hi Elena!'),
    ]

    const result = assembleBudgetedContext({
      systemMessages: system,
      history,
      modelMaxContext: 128000,
      requestedMaxTokens: 4096,
      evictionBlockTokens: 16000,
      safetyMarginTokens: 2000,
    })

    expect(result.evictedCount).toBe(0)
    expect(result.messages).toHaveLength(3)
    expect(result.messages[0]?.role).toBe('system')
  })

  it('evicts a full block (evictionBlockTokens) when budget is exceeded so subsequent turns keep prefix cache hits', () => {
    const system = [{ role: 'system', content: 'System prompt' }]
    // Each message is 400 chars = ~100 tokens + 4 overhead = 104 tokens
    const chunkText = 'a'.repeat(400)
    const history = Array.from({ length: 20 }, (_, i) =>
      buildTurnMessage(i % 2 === 0 ? 'assistant' : 'user', `${i}:${chunkText}`)
    )

    // Total history ~2080 tokens. Set maxContext=2000, output=200, safety=100 => inputBudget=1700.
    // With evictionBlockTokens=500, it should target leaving <= (1700 - 500) = 1200 tokens of history,
    // so adding a few more ~104-token turns won't shift the prefix on the next turn!
    const turn1 = assembleBudgetedContext({
      systemMessages: system,
      history,
      modelMaxContext: 2000,
      requestedMaxTokens: 200,
      evictionBlockTokens: 500,
      safetyMarginTokens: 100,
    })

    expect(turn1.evictedCount).toBeGreaterThan(0)
    expect(turn1.messages[0]?.role).toBe('system')
    expect(turn1.totalEstimatedTokens).toBeLessThanOrEqual(1700)

    const firstKeptTurn1 = turn1.messages[1]?.content

    // Simulate next turn: 1 new message added (+104 tokens), passing sticky nextStartIndex
    const historyTurn2 = [...history, buildTurnMessage('user', `20:${chunkText}`)]
    const turn2 = assembleBudgetedContext({
      systemMessages: system,
      history: historyTurn2,
      modelMaxContext: 2000,
      requestedMaxTokens: 200,
      evictionBlockTokens: 500,
      safetyMarginTokens: 100,
      previousStartIndex: turn1.nextStartIndex,
    })

    // Prefix stability: the first kept history message on turn 2 MUST be identical to turn 1!
    expect(turn2.messages[1]?.content).toBe(firstKeptTurn1)
  })
})
