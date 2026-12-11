import type { Payload } from 'payload'

import {
  checkCode,
  deleteVerification,
  resendCode,
  startVerification,
} from '@/lib/verification/codes'
import {
  isRemembered,
  REMEMBER_COOKIE,
  rememberCookieOptions,
  rememberValue,
} from '@/lib/verification/remember'

import { formLimits, guardSubmission } from './protect'
import { getForm } from './registry'
import { completeSubmission, fieldErrors } from './submit'
import type { FormDefinition, FormResult, GuardInput, PendingSubmission, SubmissionMeta } from './types'

/**
 * A visitor's submission (§8.1 H): checked → kept pending → 6-digit code to the email they typed
 * → completed (lead + email to Charge+) only when the code is right. A browser that confirmed the
 * same email in the last 30 days skips the code. Server actions in ./actions.ts call these.
 */

export type CookieJar = {
  get: (name: string) => string | undefined
  set: (name: string, value: string, opts: ReturnType<typeof rememberCookieOptions>) => void
}

type Ctx = Omit<SubmissionMeta, 'emailVerified'>

export async function startSubmission(
  payload: Payload,
  def: FormDefinition,
  values: unknown,
  guard: GuardInput,
  ctx: Ctx,
  jar: CookieJar,
): Promise<FormResult> {
  const ip = ctx.ip ?? 'unknown'
  const g = await guardSubmission(payload, { guard, ip: ctx.ip, limits: def.limits?.(ip) ?? formLimits(def.id, ip) })
  if (!g.ok) {
    return g.silent ? { status: 'done' } : { status: 'error', error: g.error, retryAfterSeconds: g.retryAfterSeconds }
  }

  const parsed = def.schema.safeParse(values)
  if (!parsed.success) return { status: 'error', error: 'invalid', fieldErrors: fieldErrors(parsed.error) }
  const email = def.emailOf(parsed.data)

  if (isRemembered(jar.get(REMEMBER_COOKIE), email)) {
    const { leadId, result } = await completeSubmission(payload, def, parsed.data, { ...ctx, emailVerified: true })
    return { status: 'done', leadId, data: result }
  }

  const pending: PendingSubmission = {
    data: parsed.data,
    meta: { locale: ctx.locale, pageUrl: ctx.pageUrl, ipCountry: ctx.ipCountry },
  }
  const started = await startVerification(payload, {
    purpose: 'form',
    email,
    locale: ctx.locale,
    ip: ctx.ip,
    formId: def.id,
    pending,
  })
  if (!started.ok) return { status: 'error', error: 'rate-limited', retryAfterSeconds: started.retryAfterSeconds }
  return { status: 'code', token: started.token, email, resendAfterSeconds: started.resendAfterSeconds }
}

/** Code check attempts per visitor IP (on top of 5 tries per code). */
const verifyLimits = (ip: string) => [{ key: `verify:ip:${ip}`, max: 30, windowSeconds: 600 }]

export async function confirmSubmission(
  payload: Payload,
  token: string,
  code: string,
  ctx: Pick<SubmissionMeta, 'ip'>,
  jar: CookieJar,
): Promise<FormResult> {
  const g = await guardSubmission(payload, {
    guard: { turnstileToken: null },
    ip: ctx.ip,
    limits: verifyLimits(ctx.ip ?? 'unknown'),
    skipFillTime: true,
    skipTurnstile: true,
  })
  if (!g.ok) return { status: 'error', error: g.silent ? 'server' : g.error, retryAfterSeconds: g.silent ? undefined : g.retryAfterSeconds }

  const check = await checkCode(payload, token, code, { purpose: 'form' })
  if (!check.ok) {
    if (check.reason === 'wrong') return { status: 'error', error: 'wrong-code', triesLeft: check.triesLeft }
    return { status: 'error', error: check.reason === 'expired' ? 'code-expired' : 'code-cancelled' }
  }

  const def = getForm(check.doc.formId ?? '')
  const pending = check.doc.pending as PendingSubmission | null
  if (!def || !pending) return { status: 'error', error: 'server' }
  const { leadId, result } = await completeSubmission(payload, def, pending.data, {
    ...pending.meta,
    ip: ctx.ip,
    emailVerified: true,
  })
  await deleteVerification(payload, check.doc.id)
  jar.set(REMEMBER_COOKIE, rememberValue(check.doc.email), rememberCookieOptions())
  return { status: 'done', leadId, data: result }
}

export async function resendSubmissionCode(
  payload: Payload,
  token: string,
  guard: GuardInput,
  ctx: Pick<SubmissionMeta, 'ip'>,
): Promise<FormResult> {
  const ip = ctx.ip ?? 'unknown'
  const g = await guardSubmission(payload, {
    guard,
    ip: ctx.ip,
    limits: [{ key: `resend:ip:${ip}`, max: 10, windowSeconds: 600 }],
    skipFillTime: true,
  })
  if (!g.ok) return { status: 'error', error: g.silent ? 'server' : g.error, retryAfterSeconds: g.silent ? undefined : g.retryAfterSeconds }

  const r = await resendCode(payload, token, { purpose: 'form', ip: ctx.ip })
  if (r.ok) return { status: 'code', token, email: '', resendAfterSeconds: r.resendAfterSeconds }
  if (r.error === 'too-soon' || r.error === 'rate-limited') {
    return { status: 'error', error: r.error, retryAfterSeconds: r.retryAfterSeconds }
  }
  return { status: 'error', error: 'code-cancelled' }
}
