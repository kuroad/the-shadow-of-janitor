import type { MiddlewareHandler } from 'hono'
import type { AppConfig } from '../config/env'
import { parseAuthHeader } from '../services/auth.service'
import type { AuthContext } from '../types/shadow'

export interface AppVariables {
  auth: AuthContext
}

export function createAuthMiddleware(config: AppConfig): MiddlewareHandler<{ Variables: AppVariables }> {
  return async (c, next) => {
    if (c.req.method === 'OPTIONS') {
      return next()
    }
    const authHeader = c.req.header('authorization')
    const authContext = parseAuthHeader(authHeader, config.UPSTREAM_API_KEY)
    c.set('auth', authContext)
    await next()
  }
}
