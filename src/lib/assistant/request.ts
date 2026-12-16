import { z } from 'zod'

/**
 * What the chat panel posts to /api/assistant. `key` is null on a chat's first message; the
 * server then checks Turnstile and starts a chat. Unknown or odd page info is dropped, not refused.
 */
export const assistantRequest = z.object({
  key: z.string().nullish(),
  message: z.string().trim().min(1).max(1000),
  locale: z.enum(['en', 'ar']).catch('en'),
  page: z
    .object({ path: z.string().max(300), title: z.string().max(200).catch('') })
    .optional()
    .catch(undefined),
  turnstileToken: z.string().max(4096).nullish(),
})
