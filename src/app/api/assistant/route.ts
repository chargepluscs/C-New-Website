import Anthropic from '@anthropic-ai/sdk'
import type { z } from 'zod'

import { getPayloadClient } from '@/lib/cms'
import {
  createChat,
  findChat,
  HISTORY_TURNS,
  isChatKey,
  newChatKey,
  pruneChats,
  recordExchange,
  tokensUsed,
  turnsOf,
} from '@/lib/assistant/chats'
import { saveAssistantLead } from '@/lib/assistant/lead'
import { assistantRequest as bodySchema } from '@/lib/assistant/request'
import { assistantModel, type ChatTurn, estimateCostUsd, runAssistant, type Usage } from '@/lib/assistant/run'
import { hitLimits } from '@/lib/forms/rate-limit'
import { clientIp, visitorCountry } from '@/lib/request-info'
import { localizedHref } from '@/lib/routes'
import { getSettings } from '@/lib/settings'
import { absoluteUrl } from '@/lib/site'
import { verifyTurnstile } from '@/lib/turnstile'


/**
 * POST /api/assistant — one visitor message in, the assistant's reply out as a stream of
 * newline-delimited JSON events:
 *   {"type":"chat","key":"…"}   new chat started: the browser keeps this key
 *   {"type":"tool","name":"…"}  looking something up (the panel shows "Searching…")
 *   {"type":"text","text":"…"}  part of the reply
 *   {"type":"lead"}             call-back request saved
 *   {"type":"done"} / {"type":"error","error":"…"}
 *
 * Checks, in order: switched on, API key set, per-IP and site-wide rate limits, Turnstile (first
 * message of a chat), per-chat message and token caps. The conversation is stored on the server.
 */

export const dynamic = 'force-dynamic'
export const maxDuration = 60


type ErrorCode = 'off' | 'invalid' | 'rate-limited' | 'turnstile' | 'limit' | 'server'

const fail = (error: ErrorCode, status: number, extra: Record<string, unknown> = {}) =>
  Response.json({ error, ...extra }, { status })

/** Replies the server writes itself, when the model can't. */
const fallback = {
  en: {
    refusal: "Sorry, I can't help with that here. For anything about your company's IT, our team is one message away on WhatsApp.",
    empty: "Sorry, I couldn't find an answer to that. Our team can help directly on WhatsApp.",
  },
  ar: {
    refusal: 'عذرًا، لا أستطيع المساعدة في هذا هنا. لأي شيء يخص تكنولوجيا المعلومات في شركتك، فريقنا متاح على واتساب.',
    empty: 'عذرًا، لم أجد إجابة لهذا. يمكن لفريقنا مساعدتك مباشرة على واتساب.',
  },
}

const safePath = (path: string | undefined, locale: string) =>
  path && path.startsWith('/') && !path.startsWith('//') ? path : `/${locale}`

export async function POST(request: Request) {
  let body: z.infer<typeof bodySchema>
  try {
    const parsed = bodySchema.safeParse(await request.json())
    if (!parsed.success) return fail('invalid', 400)
    body = parsed.data
  } catch {
    return fail('invalid', 400)
  }

  const payload = await getPayloadClient()
  const doc = await payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true })
  const cfg = doc.assistant ?? {}
  if (!cfg.enabled) return fail('off', 404)
  if (!process.env.ANTHROPIC_API_KEY) {
    payload.logger.error('AI assistant is switched on but ANTHROPIC_API_KEY is not set')
    return fail('off', 503)
  }

  const ip = clientIp(request.headers)
  const limited = await hitLimits(payload, [
    { key: `assistant:ip:${ip}:10m`, max: 20, windowSeconds: 600 },
    { key: `assistant:ip:${ip}:1d`, max: 120, windowSeconds: 86_400 },
    // Site-wide ceiling on messages per day, whatever the IPs: caps the worst-case daily bill.
    { key: 'assistant:all:1d', max: 3000, windowSeconds: 86_400 },
  ])
  if (!limited.ok) return fail('rate-limited', 429, { retryAfterSeconds: limited.retryAfterSeconds })

  const locale = body.locale
  const path = safePath(body.page?.path, locale)
  let key = isChatKey(body.key) ? body.key : null
  let chat = key ? await findChat(payload, key) : null
  if (!chat) {
    const turnstile = await verifyTurnstile(body.turnstileToken, ip)
    if (!turnstile.ok) {
      payload.logger.warn(`Turnstile refused an assistant chat: ${turnstile.reason}`)
      return fail('turnstile', 403)
    }
    key = newChatKey()
    chat = await createChat(payload, key, {
      locale,
      pageUrl: absoluteUrl(path),
      ipCountry: visitorCountry(request.headers),
    })
    void pruneChats(payload, cfg.retentionDays ?? 90)
  }
  const started = !isChatKey(body.key) || body.key !== key

  if (
    (chat.turns ?? 0) >= (cfg.maxMessagesPerChat ?? 30) ||
    tokensUsed(chat) >= (cfg.maxTokensPerChat ?? 100_000)
  ) {
    return fail('limit', 429)
  }

  const settings = await getSettings(locale)
  const past: ChatTurn[] = turnsOf(chat)
    .slice(-HISTORY_TURNS)
    .map(({ role, text }) => ({ role, text }))
  while (past[0]?.role === 'assistant') past.shift()
  const history: ChatTurn[] = [...past, { role: 'user', text: body.message }]

  const meta = {
    locale,
    pageUrl: absoluteUrl(path),
    ip,
    ipCountry: visitorCountry(request.headers),
    emailVerified: false,
  } as const
  const currentChat = chat
  const chatKey = key!

  const encoder = new TextEncoder()
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: Record<string, unknown>) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`))
      let answer = ''
      let usage: Usage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }
      let leadId: number | undefined
      try {
        if (started) send({ type: 'chat', key: chatKey })
        const run = runAssistant({
          locale,
          history,
          page: { path, title: body.page?.title ?? '' },
          settings: {
            whatsappUrl: settings.wa(),
            phones: settings.phones,
            email: settings.email,
            clientPortalUrl: localizedHref(locale, settings.clientPortalUrl),
            officeCities: settings.offices.map((o) => o.city).filter(Boolean),
            extra: cfg.instructions ?? '',
          },
          tools: {
            leadSaved: Boolean(currentChat.lead),
            saveLead: (lead) => saveAssistantLead(payload, lead, meta, currentChat.id),
          },
          signal: request.signal,
        })
        let step = await run.next()
        while (!step.done) {
          const event = step.value
          if (event.type === 'text') answer += event.text
          if (event.type === 'lead') leadId = event.leadId
          send(event.type === 'lead' ? { type: 'lead' } : event)
          step = await run.next()
        }
        usage = step.value.usage
        if (step.value.stop === 'refusal' || !answer.trim()) {
          const extra = step.value.stop === 'refusal' ? fallback[locale].refusal : fallback[locale].empty
          const text = answer.trim() ? `\n\n${extra}` : extra
          answer += text
          send({ type: 'text', text })
        }
        send({ type: 'done' })
      } catch (err) {
        if (!request.signal.aborted) {
          const status = err instanceof Anthropic.APIError ? err.status : undefined
          payload.logger.error({ err, status }, 'AI assistant reply failed')
          send({ type: 'error', error: 'server' })
        }
      } finally {
        try {
          await recordExchange(payload, currentChat, {
            question: body.message,
            answer,
            usage,
            costUsd: estimateCostUsd(usage, assistantModel()),
            leadId,
          })
        } catch (err) {
          payload.logger.error({ err }, 'saving the assistant chat failed')
        }
        try {
          controller.close()
        } catch {
          // Visitor already gone.
        }
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Accel-Buffering': 'no',
    },
  })
}
