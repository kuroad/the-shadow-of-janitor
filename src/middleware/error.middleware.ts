import type { ErrorHandler } from 'hono'
import { ZodError } from 'zod'
import { AuthError } from '../services/auth.service'
import { ProxyUpstreamError } from '../services/proxy.service'

export const errorHandler: ErrorHandler = (err, c) => {
  if (err instanceof AuthError) {
    return c.json(
      {
        error: {
          message: err.message,
          type: 'authentication_error',
          code: 'invalid_api_key',
        },
      },
      401
    )
  }

  if (err instanceof ZodError) {
    return c.json(
      {
        error: {
          message: 'Invalid request payload',
          type: 'invalid_request_error',
          code: 'validation_error',
        },
      },
      400
    )
  }

  if (err instanceof ProxyUpstreamError) {
    const status = err.status >= 400 && err.status < 600 ? err.status : 502
    return c.json(
      {
        error: {
          message: err.message,
          type: 'upstream_error',
          code: 'upstream_failed',
        },
      },
      status as 400 | 401 | 403 | 404 | 429 | 500 | 502 | 503
    )
  }

  console.error('Unhandled proxy error:', err instanceof Error ? err.message : 'Unknown error')
  return c.json(
    {
      error: {
        message: 'Internal server error',
        type: 'server_error',
        code: 'internal_error',
      },
    },
    500
  )
}
