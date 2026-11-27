import { describe, expect, it } from 'bun:test'
import {
  buildTurnMessage,
  computeContentHash,
  normalizeMessageContent,
  planSessionAlignment,
  splitSystemAndTurns,
} from '../../src/services/alignment.service'
import type { ChatMessage } from '../../src/types/openai'
import type { StoredMessage } from '../../src/types/shadow'

function makeStored(
  subSessionId: string,
  items: Array<{ role: 'user' | 'assistant'; content: string }>
): StoredMessage[] {
  return items.map((item, idx) => {
    const turn = buildTurnMessage(item.role, item.content)
    return {
      ...turn,
      id: idx + 1,
      subSessionId,
      seqIndex: idx,
      isActive: true,
      createdAt: 1000 + idx,
    }
  })
}

function makeRange(start: number, end: number): Array<{ role: 'user' | 'assistant'; content: string }> {
  const result: Array<{ role: 'user' | 'assistant'; content: string }> = []
  for (let i = start; i <= end; i++) {
    result.push({
      role: i % 2 === 1 ? 'assistant' : 'user',
      content: `Message #${i}`,
    })
  }
  return result
}

describe('alignment.service', () => {
  it('normalizes whitespace/newlines consistently without mutating content', () => {
    const a = normalizeMessageContent('Hello\r\nworld  \n')
    const b = normalizeMessageContent('Hello\nworld')
    expect(a).toBe(b)
    expect(computeContentHash('Hello\r\nworld  ')).toBe(computeContentHash('Hello\nworld'))
  })

  it('separates system/developer messages from user/assistant turns', () => {
    const messages: ChatMessage[] = [
      { role: 'system', content: 'Card + Lorebook' },
      { role: 'assistant', content: 'Greeting' },
      { role: 'user', content: 'Hi' },
    ]
    const { systemMessages, incomingTurns } = splitSystemAndTurns(messages)
    expect(systemMessages).toHaveLength(1)
    expect(incomingTurns).toHaveLength(2)
    expect(incomingTurns[0]?.role).toBe('assistant')
    expect(incomingTurns[1]?.role).toBe('user')
  })

  it('creates a NEW_SESSION when no sub_session matches', () => {
    const incoming = [buildTurnMessage('assistant', 'Greeting'), buildTurnMessage('user', 'Hello')]
    const plan = planSessionAlignment([], incoming)

    expect(plan.strategy).toBe('NEW_SESSION')
    expect(plan.matchedSubSessionId).toBeNull()
    expect(plan.messagesToAppend).toHaveLength(2)
    expect(plan.finalHistory).toHaveLength(2)
  })

  it('performs EXACT_SYNC and appends only the new user message', () => {
    const stored = makeStored('sub-1', [
      { role: 'assistant', content: 'Greeting' },
      { role: 'user', content: 'Hi' },
      { role: 'assistant', content: 'Hello there!' },
    ])
    const incoming = [
      buildTurnMessage('assistant', 'Greeting'),
      buildTurnMessage('user', 'Hi'),
      buildTurnMessage('assistant', 'Hello there!'),
      buildTurnMessage('user', 'How are you?'),
    ]

    const plan = planSessionAlignment([{ subSessionId: 'sub-1', messages: stored }], incoming)

    expect(plan.strategy).toBe('EXACT_SYNC')
    expect(plan.matchedSubSessionId).toBe('sub-1')
    expect(plan.deactivateFromSeqIndex).toBeNull()
    expect(plan.messagesToAppend).toHaveLength(1)
    expect(plan.messagesToAppend[0]?.content).toBe('How are you?')
    expect(plan.finalHistory).toHaveLength(4)
  })

  it('handles swipe/regenerate by deactivating the old assistant message', () => {
    const stored = makeStored('sub-1', [
      { role: 'assistant', content: 'Greeting' },
      { role: 'user', content: 'Hi' },
      { role: 'assistant', content: 'Old response to discard' },
    ])
    const incoming = [
      buildTurnMessage('assistant', 'Greeting'),
      buildTurnMessage('user', 'Hi'),
    ]

    const plan = planSessionAlignment([{ subSessionId: 'sub-1', messages: stored }], incoming)

    expect(plan.strategy).toBe('EXACT_SYNC')
    expect(plan.deactivateFromSeqIndex).toBe(2)
    expect(plan.messagesToAppend).toHaveLength(0)
    expect(plan.finalHistory).toHaveLength(2)
  })

  it('recovers full 1..200 history when JanitorAI truncates 1..71 and sends 72..201', () => {
    const full = makeRange(1, 200)
    const stored = makeStored('sub-1', full)

    const truncatedIncoming = makeRange(72, 200).map((m) => buildTurnMessage(m.role, m.content))
    truncatedIncoming.push(buildTurnMessage('user', 'Message #201'))

    const plan = planSessionAlignment(
      [{ subSessionId: 'sub-1', messages: stored }],
      truncatedIncoming
    )

    expect(plan.strategy).toBe('TRUNCATED_SYNC')
    expect(plan.matchedSubSessionId).toBe('sub-1')
    expect(plan.deactivateFromSeqIndex).toBeNull()
    expect(plan.messagesToAppend).toHaveLength(1)
    expect(plan.finalHistory).toHaveLength(201)
    expect(plan.finalHistory[0]?.content).toBe('Message #1')
    expect(plan.finalHistory[200]?.content).toBe('Message #201')
  })

  it('recovers 1..70 and replaces 71 with 71b via multi-anchor window when 71 is edited', () => {
    const full = makeRange(1, 200)
    const stored = makeStored('sub-1', full)

    const incomingItems = makeRange(71, 200)
    incomingItems[0] = { role: 'assistant', content: 'Message #71b (edited)' }
    const incoming = incomingItems.map((m) => buildTurnMessage(m.role, m.content))

    const plan = planSessionAlignment([{ subSessionId: 'sub-1', messages: stored }], incoming)

    expect(plan.strategy).toBe('MULTI_ANCHOR_RECOVERED')
    expect(plan.matchedSubSessionId).toBe('sub-1')
    expect(plan.deactivateFromSeqIndex).toBe(70)
    expect(plan.finalHistory).toHaveLength(200)
    expect(plan.finalHistory[69]?.content).toBe('Message #70')
    expect(plan.finalHistory[70]?.content).toBe('Message #71b (edited)')
    expect(plan.finalHistory[71]?.content).toBe('Message #72')
  })

  it('preserves full history when JanitorAI keeps a pinned "." placeholder after truncation', () => {
    const stored = makeStored('sub-1', [
      { role: 'user', content: '.' },
      { role: 'assistant', content: 'Greeting #1' },
      { role: 'user', content: 'Test 1' },
      { role: 'assistant', content: 'Reply 1' },
    ])
    const incoming = [
      buildTurnMessage('user', '.'),
      buildTurnMessage('assistant', 'Reply 1'),
      buildTurnMessage('user', 'Test 2'),
    ]

    const plan = planSessionAlignment([{ subSessionId: 'sub-1', messages: stored }], incoming)

    expect(plan.matchedSubSessionId).toBe('sub-1')
    expect(plan.deactivateFromSeqIndex).toBeNull()
    expect(plan.messagesToAppend).toHaveLength(1)
    expect(plan.messagesToAppend[0]?.content).toBe('Test 2')
    expect(plan.finalHistory).toHaveLength(5)
  })

  it('starts a NEW_SESSION when incoming turns belong to a completely different bot', () => {
    const stored = makeStored('sub-1', [
      { role: 'assistant', content: 'I am Elena the knight.' },
      { role: 'user', content: 'Hello Elena.' },
    ])
    const incoming = [
      buildTurnMessage('assistant', 'Welcome to Neon City, runner.'),
      buildTurnMessage('user', 'Check my cyberdeck.'),
    ]

    const plan = planSessionAlignment([{ subSessionId: 'sub-1', messages: stored }], incoming)

    expect(plan.strategy).toBe('NEW_SESSION')
    expect(plan.matchedSubSessionId).toBeNull()
  })
})
