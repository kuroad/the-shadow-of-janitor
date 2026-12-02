import type { Database } from 'bun:sqlite'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { loadConfig, type AppConfig } from './config/env'
import { createDatabase } from './db/client'
import { createAuthMiddleware, type AppVariables } from './middleware/auth.middleware'
import { errorHandler } from './middleware/error.middleware'
import { createLocalOnlyMiddleware } from './middleware/local-only.middleware'
import { SqliteDashboardRepository } from './repositories/dashboard.repository'
import { SqliteMessageRepository } from './repositories/message.repository'
import { SqliteSessionRepository } from './repositories/session.repository'
import { createChatRoutes } from './routes/chat.route'
import { createDashboardApiRoutes } from './routes/dashboard.route'
import { DashboardService } from './services/dashboard.service'
import { ProxyService } from './services/proxy.service'
import { TunnelService } from './services/tunnel.service'
import { DASHBOARD_CSS } from './ui/assets/dashboard.css'
import { DASHBOARD_JS } from './ui/assets/dashboard.js'
import { renderDashboardHtml } from './ui/dashboard.html'
import { renderLandingHtml } from './ui/landing.html'

export interface CreateAppOptions {
  readonly config?: AppConfig
  readonly db?: Database
  readonly tunnelService?: TunnelService
}

export function createApp(options: CreateAppOptions = {}): Hono<{ Variables: AppVariables }> {
  const config = options.config ?? loadConfig()
  const db = options.db ?? createDatabase(config.DB_PATH)

  const sessionRepo = new SqliteSessionRepository(db)
  const messageRepo = new SqliteMessageRepository(db)
  const dashboardRepo = new SqliteDashboardRepository(db)
  const proxyService = new ProxyService(config, sessionRepo, messageRepo)
  const dashboardService = new DashboardService(config, dashboardRepo)
  const tunnelService = options.tunnelService ?? new TunnelService(config.PORT)

  const app = new Hono<{ Variables: AppVariables }>()
  app.onError(errorHandler)
  app.use(
    '*',
    cors({
      origin: '*',
      allowMethods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
      maxAge: 86400,
    })
  )

  app.get('/', (c) => c.html(renderLandingHtml()))

  app.get('/health', (c) =>
    c.json({
      status: 'ok',
      upstream: config.UPSTREAM_BASE_URL,
      modelMaxContext: config.MODEL_MAX_CONTEXT,
    })
  )

  // Local-only Dashboard UI, static assets & API (blocked when accessed through Cloudflare Tunnel)
  const localOnly = createLocalOnlyMiddleware()
  app.get('/ui', localOnly, (c) => c.html(renderDashboardHtml()))
  app.get('/assets/dashboard.css', localOnly, (c) =>
    c.text(DASHBOARD_CSS, 200, { 'Content-Type': 'text/css; charset=utf-8' })
  )
  app.get('/assets/dashboard.js', localOnly, (c) =>
    c.text(DASHBOARD_JS, 200, { 'Content-Type': 'application/javascript; charset=utf-8' })
  )
  app.use('/api/*', localOnly)
  app.route('/api', createDashboardApiRoutes(dashboardService, tunnelService))

  const v1 = new Hono<{ Variables: AppVariables }>()
  v1.use('*', createAuthMiddleware(config))
  v1.route('/', createChatRoutes(config, proxyService))

  app.route('/v1', v1)

  return app
}

if (import.meta.main) {
  const config = loadConfig()
  const tunnelService = new TunnelService(config.PORT)
  const app = createApp({ config, tunnelService })
  console.log(`Shadow History Proxy listening on http://localhost:${config.PORT}/v1`)
  Bun.serve({
    port: config.PORT,
    fetch: app.fetch,
    idleTimeout: 120,
  })

  const shutdown = () => {
    void tunnelService.stop().finally(() => process.exit(0))
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}
