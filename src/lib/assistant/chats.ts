import { createHash, randomBytes } from 'crypto'

import type { Payload } from 'payload'

import type { AssistantChat } from '@/payload-types'

import type { ChatTurn, Usage } from './run'

/**
 * Conversations live on the server (collection `assistant-chats`): the browser holds only a random
 * chat key, and sends just its new message. So the history the model sees can't be forged, and
 * a visitor can't skip the per-chat limits by editing it. Keys are stored as SHA-256 hashes.
 */

export type StoredTurn = ChatTurn & { at: string }

/** Messages the model sees from the past: enough for context, and caps the cost of long chats. */
export const HISTORY_TURNS = 16

export const newChatKey = () => randomBytes(24).toString('base64url')
const hashKey = (key: string) => createHash('sha256').update(key).digest('hex')
export const isChatKey = (key: unknown): key is string => typeof key === 'string' && /^[\w-]{32}$/.test(key)

export async function findChat(payload: Payload, key: string): Promise<AssistantChat | null> {
  const res = await payload.find({
    collection: 'assistant-chats',
    where: { keyHash: { equals: hashKey(key) } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return res.docs[0] ?? null
}

export async function createChat(
  payload: Payload,
  key: string,
  data: { locale: 'en' | 'ar'; pageUrl: string; ipCountry: string | null },
): Promise<AssistantChat> {
  return payload.create({
    collection: 'assistant-chats',
    overrideAccess: true,
    data: {
      keyHash: hashKey(key),
      locale: data.locale,
      pageUrl: data.pageUrl,
      ipCountry: data.ipCountry,
      messages: [],
      turns: 0,
      lastMessageAt: new Date().toISOString(),
    },
  })
}

export const turnsOf = (chat: AssistantChat): StoredTurn[] =>
  Array.isArray(chat.messages) ? (chat.messages as StoredTurn[]) : []

export const tokensUsed = (chat: AssistantChat) =>
  (chat.usage?.input ?? 0) + (chat.usage?.output ?? 0) + (chat.usage?.cacheRead ?? 0) + (chat.usage?.cacheWrite ?? 0)

/** Append the visitor's message and the reply, and add the reply's tokens and cost. */
export async function recordExchange(
  payload: Payload,
  chat: AssistantChat,
  exchange: { question: string; answer: string; usage: Usage; costUsd: number; leadId?: number },
): Promise<void> {
  const at = new Date().toISOString()
  const turns = [
    ...turnsOf(chat),
    { role: 'user' as const, text: exchange.question, at },
    ...(exchange.answer.trim() ? [{ role: 'assistant' as const, text: exchange.answer, at }] : []),
  ]
  const u = chat.usage ?? {}
  await payload.update({
    collection: 'assistant-chats',
    id: chat.id,
    overrideAccess: true,
    data: {
      messages: turns,
      firstQuestion: chat.firstQuestion || exchange.question.slice(0, 120),
      turns: (chat.turns ?? 0) + 1,
      lastMessageAt: at,
      usage: {
        input: (u.input ?? 0) + exchange.usage.input,
        output: (u.output ?? 0) + exchange.usage.output,
        cacheRead: (u.cacheRead ?? 0) + exchange.usage.cacheRead,
        cacheWrite: (u.cacheWrite ?? 0) + exchange.usage.cacheWrite,
      },
      costUsd: Math.round(((chat.costUsd ?? 0) + exchange.costUsd) * 1e6) / 1e6,
      ...(exchange.leadId ? { lead: exchange.leadId } : {}),
    },
  })
}

/** Now and then, delete chats older than the retention period (days). */
export async function pruneChats(payload: Payload, retentionDays: number, chance = 0.02): Promise<void> {
  if (Math.random() >= chance || !(retentionDays > 0)) return
  const before = new Date(Date.now() - retentionDays * 86_400_000).toISOString()
  await payload
    .delete({ collection: 'assistant-chats', where: { lastMessageAt: { less_than: before } }, overrideAccess: true })
    .catch((err) => payload.logger.warn({ err }, 'pruning old assistant chats failed'))
}
