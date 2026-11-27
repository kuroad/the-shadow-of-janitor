import { Hono } from 'hono'
import type { AppConfig } from '../config/env'
import type { AppVariables } from '../middleware/auth.middleware'
import type { ProxyService } from '../services/proxy.service'
import { chatCompletionRequestSchema } from '../types/openai'

export function createChatRoutes(
  config: AppConfig,
  proxyService: ProxyService
): Hono<{ Variables: AppVariables }> {
  const router = new Hono<{ Variables: AppVariables }>()

  router.post('/chat/completions', async (c) => {
    const rawBody = await c.req.json()
    const payload = chatCompletionRequestSchema.parse(rawBody)
    const auth = c.get('auth')
    return proxyService.handleChatCompletion(auth, payload)
  })

  router.get('/models', async (c) => {
    const auth = c.get('auth')
    const upstreamRes = await fetch(`${config.UPSTREAM_BASE_URL}/models`, {
      headers: {
        Authorization: `Bearer ${auth.upstreamApiKey}`,
      },
    })
    const body = await upstreamRes.text()
    return new Response(body, {
      status: upstreamRes.status,
      headers: { 'Content-Type': upstreamRes.headers.get('Content-Type') ?? 'application/json' },
    })
  })

  return router
}
