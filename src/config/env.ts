import { z } from 'zod'

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(8787),
  UPSTREAM_BASE_URL: z.string().url().default('https://api.deepseek.com/v1'),
  UPSTREAM_API_KEY: z.string().optional().default(''),
  MODEL_MAX_CONTEXT: z.coerce.number().int().positive().default(128000),
  EVICTION_BLOCK_TOKENS: z.coerce.number().int().nonnegative().default(16000),
  SAFETY_MARGIN_TOKENS: z.coerce.number().int().nonnegative().default(2000),
  DB_PATH: z.string().min(1).default('./data/shadow.db'),
})

export type AppConfig = Readonly<z.infer<typeof envSchema>>

export function loadConfig(source: Record<string, string | undefined> = process.env): AppConfig {
  const parsed = envSchema.safeParse(source)
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')
    throw new Error(`Invalid environment configuration: ${issues}`)
  }
  return Object.freeze({
    ...parsed.data,
    UPSTREAM_BASE_URL: parsed.data.UPSTREAM_BASE_URL.replace(/\/+$/, ''),
  })
}
