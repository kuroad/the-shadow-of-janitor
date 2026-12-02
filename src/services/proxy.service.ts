import type { AppConfig } from '../config/env'
import type { MessageRepository } from '../repositories/message.repository'
import type { SessionRepository } from '../repositories/session.repository'
import type { ChatCompletionRequest } from '../types/openai'
import type { AuthContext } from '../types/shadow'
import {
  buildTurnMessage,
  planSessionAlignment,
  splitSystemAndTurns,
} from './alignment.service'
import { assembleBudgetedContext } from './context-budget.service'

export class ProxyUpstreamError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message)
    this.name = 'ProxyUpstreamError'
  }
}

export class ProxyService {
  constructor(
    private readonly config: AppConfig,
    private readonly sessionRepo: SessionRepository,
    private readonly messageRepo: MessageRepository
  ) {}

  async handleChatCompletion(
    auth: AuthContext,
    payload: ChatCompletionRequest
  ): Promise<Response> {
    const { systemMessages, incomingTurns } = splitSystemAndTurns(payload.messages)

    const existingSessions = this.sessionRepo.findByNamespaceHash(auth.namespaceHash)
    const candidates = existingSessions.map((session) => ({
      subSessionId: session.id,
      messages: this.messageRepo.findActiveBySessionId(session.id),
    }))

    const plan = planSessionAlignment(candidates, incomingTurns)

    let activeSession = existingSessions.find((s) => s.id === plan.matchedSubSessionId)
    if (!activeSession) {
      activeSession = this.sessionRepo.create(auth.namespaceHash, auth.sessionLabel)
    }
    const subSessionId = activeSession.id

    const syncedHistory = this.messageRepo.syncTurns(
      subSessionId,
      plan.deactivateFromSeqIndex,
      plan.messagesToAppend
    )
    this.sessionRepo.touchUpdatedAt(subSessionId, auth.sessionLabel)

    const budgeted = assembleBudgetedContext({
      systemMessages,
      history: syncedHistory,
      modelMaxContext: this.config.MODEL_MAX_CONTEXT,
      requestedMaxTokens: payload.max_tokens ?? payload.max_completion_tokens,
      evictionBlockTokens: this.config.EVICTION_BLOCK_TOKENS,
      safetyMarginTokens: this.config.SAFETY_MARGIN_TOKENS,
      previousStartIndex: activeSession.evictionStartIndex,
    })

    if (budgeted.nextStartIndex !== activeSession.evictionStartIndex) {
      this.sessionRepo.updateEvictionStartIndex(subSessionId, budgeted.nextStartIndex)
    }

    const upstreamBody = {
      ...payload,
      messages: budgeted.messages,
    }

    const upstreamRes = await fetch(`${this.config.UPSTREAM_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.upstreamApiKey}`,
      },
      body: JSON.stringify(upstreamBody),
    })

    if (!upstreamRes.ok) {
      const errText = await upstreamRes.text().catch(() => upstreamRes.statusText)
      throw new ProxyUpstreamError(upstreamRes.status, errText || 'Upstream request failed')
    }

    if (!payload.stream) {
      const data = (await upstreamRes.json()) as {
        choices?: Array<{ message?: { content?: string } }>
      }
      const assistantContent = data.choices?.[0]?.message?.content
      if (typeof assistantContent === 'string' && assistantContent.length > 0) {
        this.persistAssistantReply(subSessionId, assistantContent)
      }
      return Response.json(data, { status: upstreamRes.status })
    }

    return this.createStreamingResponse(upstreamRes, subSessionId)
  }

  private persistAssistantReply(subSessionId: string, content: string): void {
    const assistantTurn = buildTurnMessage('assistant', content)
    this.messageRepo.syncTurns(subSessionId, null, [assistantTurn])
    this.sessionRepo.touchUpdatedAt(subSessionId)
  }

  private createStreamingResponse(upstreamRes: Response, subSessionId: string): Response {
    const body = upstreamRes.body
    if (!body) {
      throw new ProxyUpstreamError(502, 'Upstream returned empty stream body')
    }

    const decoder = new TextDecoder()
    let sseBuffer = ''
    let accumulatedContent = ''
    const persist = (text: string) => this.persistAssistantReply(subSessionId, text)

    const transformStream = new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        controller.enqueue(chunk)
        sseBuffer += decoder.decode(chunk, { stream: true })

        const lines = sseBuffer.split('\n')
        sseBuffer = lines.pop() ?? ''

        for (const rawLine of lines) {
          const line = rawLine.trim()
          if (!line.startsWith('data:')) continue
          const dataPart = line.slice('data:'.length).trim()
          if (!dataPart || dataPart === '[DONE]') continue

          try {
            const parsed = JSON.parse(dataPart) as {
              choices?: Array<{ delta?: { content?: string } }>
            }
            const delta = parsed.choices?.[0]?.delta?.content
            if (typeof delta === 'string') {
              accumulatedContent += delta
            }
          } catch {
            // Ignore partial or non-JSON SSE comments
          }
        }
      },
      flush() {
        if (accumulatedContent.length > 0) {
          persist(accumulatedContent)
        }
      },
    })

    const piped = body.pipeThrough(transformStream)
    return new Response(piped, {
      status: upstreamRes.status,
      headers: {
        'Content-Type': upstreamRes.headers.get('Content-Type') ?? 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    })
  }
}
