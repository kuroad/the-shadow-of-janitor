import { describe, expect, it } from 'bun:test'
import type { AppConfig } from '../../src/config/env'
import { createDatabase } from '../../src/db/client'
import { createApp } from '../../src/index'
import type { TunnelService, TunnelState } from '../../src/services/tunnel.service'

function makeConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  return {
    PORT: 8790,
    UPSTREAM_BASE_URL: 'https://api.deepseek.com/v1',
    UPSTREAM_API_KEY: 'sk-test',
    MODEL_MAX_CONTEXT: 1000000,
    EVICTION_BLOCK_TOKENS: 16000,
    SAFETY_MARGIN_TOKENS: 2000,
    DB_PATH: './data/shadow.dev.db',
    ...overrides,
  }
}

describe('Dashboard UI & API integration', () => {
  it('serves the landing page on GET /', async () => {
    const app = createApp({ config: makeConfig(), db: createDatabase(':memory:') })
    const res = await app.request('/')
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('The Shadow of Janitor')
    expect(html).toContain('Oswald')
    expect(html).toContain('#2ee59d')
  })

  it('serves /ui on localhost and blocks /ui and /api/* when accessed through Cloudflare Tunnel', async () => {
    const app = createApp({ config: makeConfig(), db: createDatabase(':memory:') })

    const localUi = await app.request('/ui')
    expect(localUi.status).toBe(200)
    const html = await localUi.text()
    expect(html).toContain('<meta name="color-scheme" content="light dark">')
    expect(html).toContain('The Shadow of Janitor')

    const tunnelUi = await app.request('/ui', {
      headers: { 'cf-connecting-ip': '203.0.113.10' },
    })
    expect(tunnelUi.status).toBe(403)

    const tunnelApi = await app.request('/api/overview', {
      headers: { 'cf-connecting-ip': '203.0.113.10' },
    })
    expect(tunnelApi.status).toBe(403)
  })

  it('supports seeding in dev, listing sessions, restoring swiped messages, exporting, and deleting', async () => {
    const app = createApp({ config: makeConfig(), db: createDatabase(':memory:') })

    const seedRes = await app.request('/api/dev/seed', { method: 'POST' })
    expect(seedRes.status).toBe(201)
    const { seededSessionId } = (await seedRes.json()) as { seededSessionId: string }
    expect(seededSessionId).toBeTruthy()

    const ovRes = await app.request('/api/overview')
    expect(ovRes.status).toBe(200)
    const overview = (await ovRes.json()) as {
      environment: string
      totalSessions: number
      totalActiveMessages: number
    }
    expect(overview.environment).toBe('dev')
    expect(overview.totalSessions).toBe(1)
    expect(overview.totalActiveMessages).toBe(4)

    const sessRes = await app.request('/api/sessions')
    const { sessions } = (await sessRes.json()) as {
      sessions: Array<{ id: string; sessionLabel: string | null; inactiveCount: number }>
    }
    expect(sessions).toHaveLength(1)
    expect(sessions[0]?.sessionLabel).toBe('miyuki-demo')
    expect(sessions[0]?.inactiveCount).toBe(1)

    const msgRes = await app.request(
      `/api/sessions/${seededSessionId}/messages?includeInactive=true`
    )
    const { messages } = (await msgRes.json()) as {
      messages: Array<{ id: number; seqIndex: number; isActive: boolean; content: string }>
    }
    expect(messages).toHaveLength(5)
    const swipedMsg = messages.find((m) => !m.isActive)
    expect(swipedMsg).toBeDefined()

    // Restore swiped version
    const restoreRes = await app.request(
      `/api/sessions/${seededSessionId}/restore/${swipedMsg!.id}`,
      { method: 'POST' }
    )
    expect(restoreRes.status).toBe(200)

    const activeAfterRestore = await app.request(
      `/api/sessions/${seededSessionId}/messages?includeInactive=false`
    )
    const { messages: restoredMessages } = (await activeAfterRestore.json()) as {
      messages: Array<{ id: number; content: string }>
    }
    expect(restoredMessages.some((m) => m.id === swipedMsg!.id)).toBe(true)

    // Export Markdown & JSON
    const exportMd = await app.request(`/api/sessions/${seededSessionId}/export?format=md`)
    expect(exportMd.status).toBe(200)
    expect(await exportMd.text()).toContain('# Shadow History Export')

    const exportJson = await app.request(`/api/sessions/${seededSessionId}/export?format=json`)
    expect(exportJson.status).toBe(200)
    const jsonBody = (await exportJson.json()) as { totalMessages: number }
    expect(jsonBody.totalMessages).toBe(4)

    // Delete session
    const delRes = await app.request(`/api/sessions/${seededSessionId}`, { method: 'DELETE' })
    expect(delRes.status).toBe(200)

    const afterDelete = await app.request('/api/sessions')
    const { sessions: remaining } = (await afterDelete.json()) as { sessions: unknown[] }
    expect(remaining).toHaveLength(0)
  })

  it('disables /api/dev/seed when running in production config', async () => {
    const prodApp = createApp({
      config: makeConfig({ PORT: 8787, DB_PATH: './data/shadow.db' }),
      db: createDatabase(':memory:'),
    })
    const res = await prodApp.request('/api/dev/seed', { method: 'POST' })
    expect(res.status).toBe(403)
  })

  it('serves separated static CSS and JS assets locally and blocks them over tunnel', async () => {
    const app = createApp({ config: makeConfig(), db: createDatabase(':memory:') })

    const cssRes = await app.request('/assets/dashboard.css')
    expect(cssRes.status).toBe(200)
    expect(cssRes.headers.get('content-type')).toContain('text/css')

    const jsRes = await app.request('/assets/dashboard.js')
    expect(jsRes.status).toBe(200)
    expect(jsRes.headers.get('content-type')).toContain('application/javascript')

    const blockedCss = await app.request('/assets/dashboard.css', {
      headers: { 'cf-connecting-ip': '203.0.113.10' },
    })
    expect(blockedCss.status).toBe(403)
  })

  it('exposes optional tunnel status, start, and stop endpoints', async () => {
    let currentState: TunnelState = {
      available: true,
      status: 'stopped',
      publicUrl: null,
      proxyEndpointUrl: null,
      error: null,
    }
    const mockTunnel = {
      getState: async () => currentState,
      start: async () => {
        currentState = {
          available: true,
          status: 'running',
          publicUrl: 'https://demo.trycloudflare.com',
          proxyEndpointUrl: 'https://demo.trycloudflare.com/v1/chat/completions',
          error: null,
        }
        return currentState
      },
      stop: async () => {
        currentState = {
          available: true,
          status: 'stopped',
          publicUrl: null,
          proxyEndpointUrl: null,
          error: null,
        }
        return currentState
      },
    } as unknown as TunnelService

    const app = createApp({
      config: makeConfig(),
      db: createDatabase(':memory:'),
      tunnelService: mockTunnel,
    })

    const statusRes = await app.request('/api/tunnel/status')
    expect(statusRes.status).toBe(200)
    expect(((await statusRes.json()) as TunnelState).status).toBe('stopped')

    const startRes = await app.request('/api/tunnel/start', { method: 'POST' })
    expect(startRes.status).toBe(200)
    const started = (await startRes.json()) as TunnelState
    expect(started.status).toBe('running')
    expect(started.proxyEndpointUrl).toBe('https://demo.trycloudflare.com/v1/chat/completions')

    const stopRes = await app.request('/api/tunnel/stop', { method: 'POST' })
    expect(stopRes.status).toBe(200)
    expect(((await stopRes.json()) as TunnelState).status).toBe('stopped')
  })
})
