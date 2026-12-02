export type TunnelStatus = 'stopped' | 'starting' | 'running' | 'error' | 'unavailable'

export interface TunnelState {
  readonly available: boolean
  readonly status: TunnelStatus
  readonly publicUrl: string | null
  readonly proxyEndpointUrl: string | null
  readonly error: string | null
}

const TRY_CLOUDFLARE_URL_RE = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/i

export class TunnelService {
  private process: ReturnType<typeof Bun.spawn> | null = null
  private status: TunnelStatus = 'stopped'
  private publicUrl: string | null = null
  private lastError: string | null = null
  private availableCache: boolean | null = null

  constructor(private readonly localPort: number) {}

  async isCloudflaredAvailable(): Promise<boolean> {
    if (this.availableCache !== null) {
      return this.availableCache
    }
    try {
      const proc = Bun.spawn(['cloudflared', '--version'], {
        stdout: 'ignore',
        stderr: 'ignore',
      })
      const code = await proc.exited
      this.availableCache = code === 0
    } catch {
      this.availableCache = false
    }
    return this.availableCache
  }

  async getState(): Promise<TunnelState> {
    const available = await this.isCloudflaredAvailable()
    if (!available) {
      return {
        available: false,
        status: 'unavailable',
        publicUrl: null,
        proxyEndpointUrl: null,
        error: 'cloudflared CLI is not installed on this machine.',
      }
    }

    return {
      available: true,
      status: this.status,
      publicUrl: this.publicUrl,
      proxyEndpointUrl: this.publicUrl ? `${this.publicUrl}/v1/chat/completions` : null,
      error: this.lastError,
    }
  }

  async start(): Promise<TunnelState> {
    const available = await this.isCloudflaredAvailable()
    if (!available) {
      return this.getState()
    }

    if (this.process && (this.status === 'running' || this.status === 'starting')) {
      return this.getState()
    }

    this.status = 'starting'
    this.publicUrl = null
    this.lastError = null

    try {
      const proc = Bun.spawn(
        ['cloudflared', 'tunnel', '--url', `http://localhost:${this.localPort}`],
        {
          stdout: 'pipe',
          stderr: 'pipe',
        }
      )
      this.process = proc

      const watchStream = (stream: ReadableStream<Uint8Array> | null) => {
        if (!stream) return
        const reader = stream.getReader()
        const decoder = new TextDecoder()
        const pump = async () => {
          try {
            while (true) {
              const { done, value } = await reader.read()
              if (done) break
              const text = decoder.decode(value, { stream: true })
              const match = text.match(TRY_CLOUDFLARE_URL_RE)
              if (match?.[0]) {
                this.publicUrl = match[0]
                this.status = 'running'
              }
            }
          } catch {
            // Stream closed on process exit
          }
        }
        void pump()
      }

      if (proc.stdout && typeof proc.stdout !== 'number') {
        watchStream(proc.stdout)
      }
      if (proc.stderr && typeof proc.stderr !== 'number') {
        watchStream(proc.stderr)
      }

      void proc.exited.then((code) => {
        if (this.process === proc) {
          this.process = null
          if (this.status !== 'stopped') {
            this.status = code === 0 ? 'stopped' : 'error'
            if (code !== 0 && !this.lastError) {
              this.lastError = `cloudflared exited with code ${code}`
            }
          }
          this.publicUrl = null
        }
      })
    } catch (err) {
      this.status = 'error'
      this.lastError = err instanceof Error ? err.message : 'Failed to start cloudflared'
    }

    return this.getState()
  }

  async stop(): Promise<TunnelState> {
    const proc = this.process
    this.status = 'stopped'
    this.publicUrl = null
    this.lastError = null
    this.process = null

    if (proc) {
      try {
        proc.kill()
        await proc.exited
      } catch {
        // Ignore if already exited
      }
    }

    return this.getState()
  }
}
