import type { Payload } from 'payload'

import { verifyTurnstile } from '@/lib/turnstile'

import { hitLimits, type Limit } from './rate-limit'
import type { FormError, GuardInput } from './types'

/** Faster than this from first sight of the form to Send is a script, not a person. */
export const MIN_FILL_MS = 2500

export type GuardResult =
  | { ok: true }
  /** Honeypot filled: answer "done" without doing anything, so the bot learns nothing. */
  | { ok: false; silent: true }
  | { ok: false; silent?: false; error: FormError; retryAfterSeconds?: number }

/**
 * The checks every public form (and the code request/resend step) runs before touching its data:
 * honeypot, fill time, rate limits on the real visitor IP, then Turnstile.
 */
export async function guardSubmission(
  payload: Payload,
  opts: {
    guard: GuardInput
    ip: string | null
    limits: Limit[]
    /** Code resend: no fill-time check (the form was filled long ago). */
    skipFillTime?: boolean
    /** Code check: the visitor already passed Turnstile when the code was requested. */
    skipTurnstile?: boolean
    now?: number
  },
): Promise<GuardResult> {
  const { guard } = opts
  if (guard.honeypot && guard.honeypot.trim() !== '') return { ok: false, silent: true }

  if (!opts.skipFillTime) {
    const now = opts.now ?? Date.now()
    const started = Number(guard.startedAt)
    if (!Number.isFinite(started) || started > now + 60_000 || now - started < MIN_FILL_MS) {
      return { ok: false, error: 'too-fast' }
    }
  }

  const limited = await hitLimits(payload, opts.limits)
  if (!limited.ok) {
    return { ok: false, error: 'rate-limited', retryAfterSeconds: limited.retryAfterSeconds }
  }

  if (opts.skipTurnstile) return { ok: true }
  const turnstile = await verifyTurnstile(guard.turnstileToken, opts.ip)
  if (!turnstile.ok) {
    payload.logger.warn(`Turnstile refused a submission: ${turnstile.reason}`)
    return { ok: false, error: 'turnstile' }
  }
  return { ok: true }
}

/** Default per-IP limits for one form: 5 per 10 minutes, 20 per day. */
export const formLimits = (formId: string, ip: string): Limit[] => [
  { key: `form:${formId}:ip:${ip}:10m`, max: 5, windowSeconds: 600 },
  { key: `form:${formId}:ip:${ip}:1d`, max: 20, windowSeconds: 86_400 },
]
