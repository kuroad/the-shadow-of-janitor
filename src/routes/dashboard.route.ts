import { Hono } from 'hono'
import type { DashboardService } from '../services/dashboard.service'
import type { TunnelService } from '../services/tunnel.service'

export function createDashboardApiRoutes(
  dashboardService: DashboardService,
  tunnelService?: TunnelService
): Hono {
  const api = new Hono()

  api.get('/overview', (c) => {
    return c.json(dashboardService.getOverview())
  })

  api.get('/sessions', (c) => {
    return c.json({ sessions: dashboardService.listSessions() })
  })

  api.get('/sessions/:id/messages', (c) => {
    const id = c.req.param('id')
    const includeInactive = c.req.query('includeInactive') === 'true'
    const messages = dashboardService.getSessionMessages(id, includeInactive)
    if (!messages) {
      return c.json({ error: { message: 'Session not found' } }, 404)
    }
    return c.json({ messages })
  })

  api.post('/sessions/:id/restore/:messageId', (c) => {
    const id = c.req.param('id')
    const messageId = Number(c.req.param('messageId'))
    if (!Number.isInteger(messageId) || messageId <= 0) {
      return c.json({ error: { message: 'Invalid messageId' } }, 400)
    }
    const ok = dashboardService.restoreMessage(id, messageId)
    if (!ok) {
      return c.json({ error: { message: 'Message or session not found' } }, 404)
    }
    return c.json({ restored: true })
  })

  api.delete('/sessions/:id', (c) => {
    const id = c.req.param('id')
    const deleted = dashboardService.deleteSession(id)
    if (!deleted) {
      return c.json({ error: { message: 'Session not found' } }, 404)
    }
    return c.json({ deleted: true })
  })

  api.get('/sessions/:id/export', (c) => {
    const id = c.req.param('id')
    const format = c.req.query('format') === 'json' ? 'json' : 'md'
    const exported = dashboardService.exportSession(id, format)
    if (!exported) {
      return c.json({ error: { message: 'Session not found' } }, 404)
    }
    return new Response(exported.body, {
      status: 200,
      headers: {
        'Content-Type': exported.contentType,
        'Content-Disposition': `attachment; filename="${exported.filename}"`,
      },
    })
  })

  api.post('/dev/seed', (c) => {
    const sessionId = dashboardService.seedDemoSession()
    if (!sessionId) {
      return c.json({ error: { message: 'Seed endpoint is only available in dev mode' } }, 403)
    }
    return c.json({ seededSessionId: sessionId }, 201)
  })

  api.get('/tunnel/status', async (c) => {
    if (!tunnelService) {
      return c.json({
        available: false,
        status: 'unavailable',
        publicUrl: null,
        proxyEndpointUrl: null,
        error: 'Tunnel service is not enabled.',
      })
    }
    return c.json(await tunnelService.getState())
  })

  api.post('/tunnel/start', async (c) => {
    if (!tunnelService) {
      return c.json({ error: { message: 'Tunnel service is not enabled' } }, 503)
    }
    const state = await tunnelService.start()
    return c.json(state, state.available ? 200 : 400)
  })

  api.post('/tunnel/stop', async (c) => {
    if (!tunnelService) {
      return c.json({ error: { message: 'Tunnel service is not enabled' } }, 503)
    }
    return c.json(await tunnelService.stop())
  })

  return api
}
