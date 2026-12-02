import { createHash } from 'node:crypto'
import type { AuthContext } from '../types/shadow'

export class AuthError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AuthError'
  }
}

function hashNamespace(rawNamespace: string): string {
  return createHash('sha256').update(rawNamespace).digest('hex')
}

export function parseAuthHeader(
  authorizationHeader: string | undefined,
  defaultUpstreamApiKey: string
): AuthContext {
  if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
    throw new AuthError('Missing or invalid Authorization Bearer header')
  }

  const rawToken = authorizationHeader.slice('Bearer '.length).trim()
  if (!rawToken) {
    throw new AuthError('Bearer token cannot be empty')
  }

  const separatorIndex = rawToken.indexOf('::')
  if (separatorIndex !== -1) {
    const namespace = rawToken.slice(0, separatorIndex).trim()
    const upstreamApiKey = rawToken.slice(separatorIndex + 2).trim()

    if (!namespace || !upstreamApiKey) {
      throw new AuthError('Compound key must follow <namespace>::<upstream_api_key>')
    }

    return {
      namespaceHash: hashNamespace(namespace),
      sessionLabel: namespace,
      upstreamApiKey,
      mode: 'compound',
    }
  }

  if (!defaultUpstreamApiKey) {
    throw new AuthError('Server UPSTREAM_API_KEY is not configured for virtual key mode')
  }

  return {
    namespaceHash: hashNamespace(rawToken),
    sessionLabel: rawToken,
    upstreamApiKey: defaultUpstreamApiKey,
    mode: 'virtual',
  }
}
