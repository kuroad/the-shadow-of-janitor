import { afterAll, beforeAll, describe, expect, it } from 'bun:test'
import { createApp } from '../../src/index'
import { createDatabase } from '../../src/db/client'
import type { AppConfig } from '../../src/config/env'

describe('POST /v1/chat/completions integration', () => {
  let mockUpstream: ReturnType<typeof Bun.serve>
  let capturedPayloads: Array<{ authorization: string | null; body: { messages: Array<{ role: string; content: string }> } }> = []

  beforeAll(() => {
    mockUpstream = Bun.serve({
      port: 0,
      async fetch(req) {
        const body = (await req.json()) as {
          stream?: boolean
          messages: Array<{ role: string; content: string }>
        }
        capturedPayloads.push({
          authorization: req.headers.get('authorization'),
          body,
        })

        if (body.stream) {
          const encoder = new TextEncoder()
          const stream = new ReadableStream({
            start(controller) {
              controller.enqueue(
                encoder.encode(
                  'data: {"id":"chatcmpl-1","choices":[{"delta":{"role":"assistant","content":"Hello "}}]}\n\n'
                )
              )
              controller.enqueue(
                encoder.encode(
                  'data: {"id":"chatcmpl-1","choices":[{"delta":{"content":"from DeepSeek!"}}]}\n\n'
                )
              )
              controller.enqueue(encoder.encode('data: [DONE]\n\n'))
              controller.close()
            },
          })
          return new Response(stream, {
            headers: { 'Content-Type': 'text/event-stream' },
          })
        }

        return Response.json({
          id: 'chatcmpl-1',
          object: 'chat.completion',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: 'Non-stream reply' },
              finish_reason: 'stop',
            },
          ],
        })
      },
    })
  })

  afterAll(() => {
    mockUpstream.stop(true)
  })

  function setupTestApp() {
    capturedPayloads = []
    const db = createDatabase(':memory:')
    const config: AppConfig = {
      PORT: 0,
      UPSTREAM_BASE_URL: `http://127.0.0.1:${mockUpstream.port}/v1`,
      UPSTREAM_API_KEY: 'sk-deepseek-test',
      MODEL_MAX_CONTEXT: 128000,
      EVICTION_BLOCK_TOKENS: 16000,
      SAFETY_MARGIN_TOKENS: 2000,
      DB_PATH: ':memory:',
    }
    return createApp({ config, db })
  }

  it('allows CORS preflight OPTIONS /v1/chat/completions without Authorization header', async () => {
    const app = setupTestApp()
    const res = await app.request('/v1/chat/completions', {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://janitorai.com',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type,authorization',
      },
    })
    expect(res.status).toBe(204)
    expect(res.headers.get('access-control-allow-origin')).toBe('*')
  })

  it('returns 401 when Authorization header is missing', async () => {
    const app = setupTestApp()
    const res = await app.request('/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [{ role: 'user', content: 'Hi' }],
      }),
    })
    expect(res.status).toBe(401)
  })

  it('returns health status on GET /health and 400 on invalid payload', async () => {
    const app = setupTestApp()
    const healthRes = await app.request('/health')
    expect(healthRes.status).toBe(200)
    const healthBody = (await healthRes.json()) as { status: string; modelMaxContext: number }
    expect(healthBody.status).toBe('ok')
    expect(healthBody.modelMaxContext).toBe(128000)

    const badRes = await app.request('/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer my-rp-session',
      },
      body: JSON.stringify({ model: '', messages: [] }),
    })
    expect(badRes.status).toBe(400)
  })

  it('streams SSE response, persists assistant reply, and restores truncated history on next turn', async () => {
    const app = setupTestApp()

    // Turn 1: Greeting + User msg 1 (stream: true)
    const res1 = await app.request('/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer my-rp-session',
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        stream: true,
        messages: [
          { role: 'system', content: 'You are Elena.' },
          { role: 'assistant', content: 'Greeting #1' },
          { role: 'user', content: 'User #2' },
        ],
      }),
    })

    expect(res1.status).toBe(200)
    const sseText = await res1.text()
    expect(sseText).toContain('Hello ')
    expect(sseText).toContain('from DeepSeek!')
    expect(sseText).toContain('[DONE]')
    expect(capturedPayloads[0]?.authorization).toBe('Bearer sk-deepseek-test')

    // Small tick to ensure async post-stream DB commit finishes
    await Bun.sleep(20)

    // Turn 2: Simulate JanitorAI truncating Greeting #1 and User #2, sending only Assistant reply + User #4
    const res2 = await app.request('/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer my-rp-session',
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        stream: false,
        messages: [
          { role: 'system', content: 'You are Elena. [Updated Lorebook]' },
          { role: 'assistant', content: 'Hello from DeepSeek!' },
          { role: 'user', content: 'User #4' },
        ],
      }),
    })

    expect(res2.status).toBe(200)
    const payload2 = capturedPayloads[1]?.body.messages ?? []
    // Should contain: system (updated) + Greeting #1 + User #2 + Hello from DeepSeek! + User #4 = 5 messages
    expect(payload2).toHaveLength(5)
    expect(payload2[0]?.content).toBe('You are Elena. [Updated Lorebook]')
    expect(payload2[1]?.content).toBe('Greeting #1')
    expect(payload2[2]?.content).toBe('User #2')
    expect(payload2[3]?.content).toBe('Hello from DeepSeek!')
    expect(payload2[4]?.content).toBe('User #4')
  })
})
