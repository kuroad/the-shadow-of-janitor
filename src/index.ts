import type { Database } from 'bun:sqlite'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { loadConfig, type AppConfig } from './config/env'
import { createDatabase } from './db/client'
import { createAuthMiddleware, type AppVariables } from './middleware/auth.middleware'
import { errorHandler } from './middleware/error.middleware'
import { SqliteMessageRepository } from './repositories/message.repository'
import { SqliteSessionRepository } from './repositories/session.repository'
import { createChatRoutes } from './routes/chat.route'
import { ProxyService } from './services/proxy.service'

export interface CreateAppOptions {
  readonly config?: AppConfig
  readonly db?: Database
}

export function createApp(options: CreateAppOptions = {}): Hono<{ Variables: AppVariables }> {
  const config = options.config ?? loadConfig()
  const db = options.db ?? createDatabase(config.DB_PATH)

  const sessionRepo = new SqliteSessionRepository(db)
  const messageRepo = new SqliteMessageRepository(db)
  const proxyService = new ProxyService(config, sessionRepo, messageRepo)

  const app = new Hono<{ Variables: AppVariables }>()
  app.onError(errorHandler)
  app.use(
    '*',
    cors({
      origin: '*',
      allowMethods: ['GET', 'POST', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
      maxAge: 86400,
    })
  )

  app.get('/health', (c) =>
    c.json({
      status: 'ok',
      upstream: config.UPSTREAM_BASE_URL,
      modelMaxContext: config.MODEL_MAX_CONTEXT,
    })
  )

  const v1 = new Hono<{ Variables: AppVariables }>()
  v1.use('*', createAuthMiddleware(config))
  v1.route('/', createChatRoutes(config, proxyService))

  app.route('/v1', v1)

  return app
}

if (import.meta.main) {
  const config = loadConfig()
  const app = createApp({ config })
  console.log(`Shadow History Proxy listening on http://localhost:${config.PORT}/v1`)
  Bun.serve({
    port: config.PORT,
    fetch: app.fetch,
    idleTimeout: 120,
  })
}
