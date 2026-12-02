import type { AppConfig } from '../config/env'
import type {
  OverviewStats,
  SessionSummary,
  SqliteDashboardRepository,
} from '../repositories/dashboard.repository'
import type { StoredMessage } from '../types/shadow'

export interface DashboardOverview extends OverviewStats {
  readonly status: 'ok'
  readonly environment: 'dev' | 'prod'
  readonly upstreamBaseUrl: string
  readonly modelMaxContext: number
  readonly evictionBlockTokens: number
  readonly safetyMarginTokens: number
}

export class DashboardService {
  constructor(
    private readonly config: AppConfig,
    private readonly repo: SqliteDashboardRepository
  ) {}

  isDevEnvironment(): boolean {
    return (
      this.config.DB_PATH.includes('dev') ||
      this.config.DB_PATH === ':memory:'
    )
  }

  getOverview(): DashboardOverview {
    const stats = this.repo.getOverviewStats()
    return {
      status: 'ok',
      environment: this.isDevEnvironment() ? 'dev' : 'prod',
      upstreamBaseUrl: this.config.UPSTREAM_BASE_URL,
      modelMaxContext: this.config.MODEL_MAX_CONTEXT,
      evictionBlockTokens: this.config.EVICTION_BLOCK_TOKENS,
      safetyMarginTokens: this.config.SAFETY_MARGIN_TOKENS,
      ...stats,
    }
  }

  listSessions(): SessionSummary[] {
    return this.repo.listSessionSummaries()
  }

  getSessionMessages(
    subSessionId: string,
    includeInactive: boolean
  ): StoredMessage[] | null {
    if (!this.repo.getSessionExists(subSessionId)) {
      return null
    }
    return this.repo.listMessages(subSessionId, includeInactive)
  }

  restoreMessage(subSessionId: string, messageId: number): boolean {
    return this.repo.restoreMessage(subSessionId, messageId)
  }

  deleteSession(subSessionId: string): boolean {
    return this.repo.deleteSession(subSessionId)
  }

  exportSession(
    subSessionId: string,
    format: 'md' | 'json'
  ): { readonly filename: string; readonly contentType: string; readonly body: string } | null {
    const messages = this.getSessionMessages(subSessionId, false)
    if (!messages) {
      return null
    }

    const shortId = subSessionId.slice(0, 8)
    if (format === 'json') {
      return {
        filename: `shadow-session-${shortId}.json`,
        contentType: 'application/json; charset=utf-8',
        body: JSON.stringify(
          {
            sessionId: subSessionId,
            exportedAt: new Date().toISOString(),
            totalMessages: messages.length,
            messages: messages.map((m) => ({
              seqIndex: m.seqIndex,
              role: m.role,
              content: m.content,
              estimatedTokens: m.estimatedTokens,
            })),
          },
          null,
          2
        ),
      }
    }

    const lines = [
      `# Shadow History Export (${shortId})`,
      `Exported at: ${new Date().toISOString()}`,
      `Total active messages: ${messages.length}`,
      '',
      ...messages.map(
        (m) => `## #${m.seqIndex + 1} — ${m.role.toUpperCase()} (~${m.estimatedTokens} tok)\n\n${m.content}\n`
      ),
    ]

    return {
      filename: `shadow-session-${shortId}.md`,
      contentType: 'text/markdown; charset=utf-8',
      body: lines.join('\n---\n\n'),
    }
  }

  seedDemoSession(): string | null {
    if (!this.isDevEnvironment()) {
      return null
    }
    return this.repo.seedDemoSession()
  }
}
