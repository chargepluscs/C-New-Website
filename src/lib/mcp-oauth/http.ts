import type { Payload } from 'payload'

import { hitLimits, type Limit } from '@/lib/forms/rate-limit'
import { clientIp } from '@/lib/request-info'

const MAX_BODY = 16 * 1024

export const noStore = { 'Cache-Control': 'no-store', Pragma: 'no-cache' }

/** Error in the shape OAuth clients expect (RFC 6749 §5.2). */
export const oauthError = (error: string, description: string, status = 400, headers = {}) =>
  Response.json({ error, error_description: description }, { status, headers: { ...noStore, ...headers } })

/** The request body as text, or null when it's too big to be genuine. */
export async function readBody(req: Request): Promise<string | null> {
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY) return null
  const text = await req.text()
  return text.length > MAX_BODY ? null : text
}

/** Form fields; null when a field is repeated, which OAuth forbids. */
export function uniqueParams(params: URLSearchParams): Record<string, string> | null {
  const out: Record<string, string> = {}
  for (const [k, v] of params) {
    if (Object.hasOwn(out, k)) return null
    out[k] = v
  }
  return out
}

/** Seconds to wait if this visitor is over the limit, otherwise null. */
export async function overIpLimit(payload: Payload, req: Request, name: string, limit: Omit<Limit, 'key'>) {
  const ip = clientIp(req.headers) ?? 'unknown'
  const res = await hitLimits(payload, [{ key: `mcp-oauth:${name}:ip:${ip}`, ...limit }])
  return res.ok ? null : res.retryAfterSeconds
}
