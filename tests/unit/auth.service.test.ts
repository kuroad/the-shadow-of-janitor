import { describe, expect, it } from 'bun:test'
import { loadConfig } from '../../src/config/env'
import { parseAuthHeader } from '../../src/services/auth.service'

describe('config - loadConfig', () => {
  it('loads DeepSeek defaults and strips trailing slash from UPSTREAM_BASE_URL', () => {
    const cfg = loadConfig({
      UPSTREAM_BASE_URL: 'https://api.deepseek.com/v1/',
      UPSTREAM_API_KEY: 'sk-test',
    })
    expect(cfg.UPSTREAM_BASE_URL).toBe('https://api.deepseek.com/v1')
    expect(cfg.MODEL_MAX_CONTEXT).toBe(128000)
    expect(cfg.EVICTION_BLOCK_TOKENS).toBe(16000)
  })

  it('throws on invalid environment configuration', () => {
    expect(() => loadConfig({ PORT: 'not-a-number' })).toThrow()
  })
})

describe('auth.service - parseAuthHeader', () => {
  const defaultUpstreamKey = 'sk-deepseek-env-secret'

  it('parses a virtual key and uses the configured upstream API key', () => {
    const result = parseAuthHeader('Bearer elena-slot1', defaultUpstreamKey)

    expect(result.mode).toBe('virtual')
    expect(result.sessionLabel).toBe('elena-slot1')
    expect(result.upstreamApiKey).toBe(defaultUpstreamKey)
    expect(result.namespaceHash).toHaveLength(64)
    expect(result.namespaceHash).not.toContain('elena-slot1')
  })

  it('produces deterministic SHA-256 namespace hashes for the same virtual key', () => {
    const first = parseAuthHeader('Bearer elena-slot1', defaultUpstreamKey)
    const second = parseAuthHeader('Bearer elena-slot1', defaultUpstreamKey)
    const different = parseAuthHeader('Bearer elena-slot2', defaultUpstreamKey)

    expect(first.namespaceHash).toBe(second.namespaceHash)
    expect(first.namespaceHash).not.toBe(different.namespaceHash)
  })

  it('parses a compound key (namespace::realKey) and overrides upstreamApiKey', () => {
    const result = parseAuthHeader('Bearer elena-slot1::sk-deepseek-user-key', defaultUpstreamKey)

    expect(result.mode).toBe('compound')
    expect(result.sessionLabel).toBe('elena-slot1')
    expect(result.upstreamApiKey).toBe('sk-deepseek-user-key')
    expect(result.namespaceHash).toBe(
      parseAuthHeader('Bearer elena-slot1', defaultUpstreamKey).namespaceHash
    )
  })

  it('throws on missing or malformed Authorization header', () => {
    expect(() => parseAuthHeader(undefined, defaultUpstreamKey)).toThrow()
    expect(() => parseAuthHeader('', defaultUpstreamKey)).toThrow()
    expect(() => parseAuthHeader('Basic abc123', defaultUpstreamKey)).toThrow()
    expect(() => parseAuthHeader('Bearer   ', defaultUpstreamKey)).toThrow()
  })

  it('throws when virtual key is used without configured UPSTREAM_API_KEY', () => {
    expect(() => parseAuthHeader('Bearer elena-slot1', '')).toThrow()
  })

  it('throws when compound key has empty namespace or empty upstream key', () => {
    expect(() => parseAuthHeader('Bearer ::sk-real', defaultUpstreamKey)).toThrow()
    expect(() => parseAuthHeader('Bearer ns::', defaultUpstreamKey)).toThrow()
  })
})
