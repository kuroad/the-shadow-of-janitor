import type { MiddlewareHandler } from 'hono'

const LOCAL_HOST_PATTERN = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i

export function createLocalOnlyMiddleware(): MiddlewareHandler {
  return async (c, next) => {
    const cfIp = c.req.header('cf-connecting-ip')
    const xForwardedHost = c.req.header('x-forwarded-host')
    const host = c.req.header('host')

    if (cfIp || xForwardedHost) {
      return c.json(
        { error: { message: 'Dashboard is only accessible from localhost', type: 'forbidden' } },
        403
      )
    }

    if (host && !LOCAL_HOST_PATTERN.test(host)) {
      return c.json(
        { error: { message: 'Dashboard is only accessible from localhost', type: 'forbidden' } },
        403
      )
    }

    await next()
  }
}
