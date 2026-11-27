import { z } from 'zod'

export const chatMessageRoleSchema = z.enum(['system', 'user', 'assistant', 'developer', 'tool'])
export type ChatMessageRole = z.infer<typeof chatMessageRoleSchema>

export const contentPartSchema = z
  .object({
    type: z.string(),
    text: z.string().optional(),
  })
  .passthrough()

export const chatMessageSchema = z
  .object({
    role: chatMessageRoleSchema,
    content: z.union([z.string(), z.array(contentPartSchema), z.null()]),
    name: z.string().optional(),
  })
  .passthrough()

export type ChatMessage = z.infer<typeof chatMessageSchema>

export const chatCompletionRequestSchema = z
  .object({
    model: z.string().min(1),
    messages: z.array(chatMessageSchema).min(1),
    stream: z.boolean().optional().default(false),
    max_tokens: z.number().int().positive().optional(),
    max_completion_tokens: z.number().int().positive().optional(),
  })
  .passthrough()

export type ChatCompletionRequest = z.infer<typeof chatCompletionRequestSchema>

export function extractTextContent(content: ChatMessage['content']): string {
  if (typeof content === 'string') {
    return content
  }
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part.text === 'string' ? part.text : ''))
      .filter(Boolean)
      .join('\n')
  }
  return ''
}
