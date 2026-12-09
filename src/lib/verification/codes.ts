import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'crypto'

import type { Payload, PayloadRequest } from 'payload'

import { hitLimits, type Limit } from '@/lib/forms/rate-limit'
import { toAsciiDigits } from '@/lib/forms/phone'
import { renderEmail } from '@/lib/mail/layout'
import { sendMail } from '@/lib/mail/transport'
import type { EmailVerification } from '@/payload-types'

/**
 * One code system for visitors' form emails and admin recipient addresses (§8.1 H):
 * 6 digits, stored as an HMAC, a few tries, a resend delay and per-email/per-IP send limits.
 */

export type Purpose = 'form' | 'recipient'

export const RULES = {
  form: { ttlMs: 10 * 60_000, maxTries: 5, resendAfterMs: 60_000 },
  recipient: { ttlMs: 15 * 60_000, maxTries: 5, resendAfterMs: 60_000 },
} as const

/** Codes per address per hour, and per visitor IP per hour. */
export const CODES_PER_EMAIL_PER_HOUR = 3
export const CODES_PER_IP_PER_HOUR = 10
/** Unverified items (and the form data waiting in them) live this long. */
export const KEEP_MS = 24 * 3_600_000

export const sendLimits = (email: string, ip: string | null): Limit[] => [
  { key: `code:email:${email}`, max: CODES_PER_EMAIL_PER_HOUR, windowSeconds: 3600 },
  ...(ip ? [{ key: `code:ip:${ip}`, max: CODES_PER_IP_PER_HOUR, windowSeconds: 3600 }] : []),
]

const secret = () => {
  const s = process.env.PAYLOAD_SECRET
  if (!s) throw new Error('PAYLOAD_SECRET is required for verification codes')
  return s
}

export const generateCode = () => String(randomInt(0, 1_000_000)).padStart(6, '0')

export const hashCode = (token: string, code: string) =>
  createHmac('sha256', secret()).update(`email-code:${token}:${code}`).digest('hex')

/** What the visitor typed: Arabic-Indic digits and spaces/dashes are fine. */
export const normalizeCode = (input: string) => toAsciiDigits(String(input ?? '')).replace(/\D/g, '')

function sameHash(a: string, b: string) {
  const x = Buffer.from(a, 'hex')
  const y = Buffer.from(b, 'hex')
  return x.length === y.length && timingSafeEqual(x, y)
}

const strings = {
  en: {
    subject: (code: string) => `${code} is your Charge+ verification code`,
    title: 'Confirm your email address',
    body: (minutes: number) =>
      `Enter this code to confirm your email address. It expires in ${minutes} minutes.`,
    ignore: "If you didn't ask for this code, you can ignore this email.",
    recipientBody: (minutes: number) =>
      `This address was added as a recipient for form emails on the Charge+ website. Give this code to the admin who added it, or enter it in the admin yourself. It expires in ${minutes} minutes.`,
  },
  ar: {
    subject: (code: string) => `${code} هو رمز التحقق من تشارج بلس`,
    title: 'تأكيد بريدك الإلكتروني',
    body: (minutes: number) => `أدخل هذا الرمز لتأكيد بريدك الإلكتروني. صالح لمدة ${minutes} دقائق.`,
    ignore: 'إذا لم تطلب هذا الرمز، يمكنك تجاهل هذه الرسالة.',
    recipientBody: (minutes: number) =>
      `أُضيف هذا العنوان لاستلام رسائل النماذج من موقع تشارج بلس. أعطِ هذا الرمز للمسؤول الذي أضافه. صالح لمدة ${minutes} دقيقة.`,
  },
}

async function sendCodeEmail(email: string, code: string, purpose: Purpose, locale: string) {
  const l = locale === 'ar' && purpose === 'form' ? 'ar' : 'en'
  const s = strings[l]
  const minutes = RULES[purpose].ttlMs / 60_000
  const { html, text } = renderEmail({
    locale: l,
    preheader: s.subject(code),
    title: s.title,
    paragraphs: [purpose === 'form' ? s.body(minutes) : s.recipientBody(minutes)],
    code,
    footer: `${s.ignore}\nCharge+ · chargepluscs.com`,
  })
  await sendMail({ to: email, subject: s.subject(code), html, text })
}

export type StartResult =
  | { ok: true; token: string; resendAfterSeconds: number }
  | { ok: false; error: 'rate-limited'; retryAfterSeconds: number }

/** New code for an address: checks the send limits, stores the hash, emails the code. */
export async function startVerification(
  payload: Payload,
  opts: {
    purpose: Purpose
    email: string
    locale?: string
    ip?: string | null
    formId?: string
    pending?: unknown
    recipient?: number
    now?: number
    /** Inside a document save (recipient hooks): use its transaction. */
    req?: PayloadRequest
  },
): Promise<StartResult> {
  const email = opts.email.trim().toLowerCase()
  const limited = await hitLimits(payload, sendLimits(email, opts.ip ?? null))
  if (!limited.ok) return { ok: false, error: 'rate-limited', retryAfterSeconds: limited.retryAfterSeconds }

  await cleanupVerifications(payload, opts.now)
  const now = opts.now ?? Date.now()
  const rules = RULES[opts.purpose]
  const token = randomBytes(24).toString('base64url')
  const code = generateCode()
  await payload.create({
    collection: 'email-verifications',
    overrideAccess: true,
    req: opts.req,
    data: {
      token,
      purpose: opts.purpose,
      email,
      codeHash: hashCode(token, code),
      expiresAt: new Date(now + rules.ttlMs).toISOString(),
      lastSentAt: new Date(now).toISOString(),
      tries: 0,
      status: 'pending',
      locale: opts.locale ?? 'en',
      formId: opts.formId,
      pending: (opts.pending ?? null) as never,
      recipient: opts.recipient,
    },
  })
  await sendCodeEmail(email, code, opts.purpose, opts.locale ?? 'en')
  return { ok: true, token, resendAfterSeconds: rules.resendAfterMs / 1000 }
}

async function byToken(payload: Payload, token: string): Promise<EmailVerification | null> {
  if (!token || typeof token !== 'string' || token.length > 64) return null
  const res = await payload.find({
    collection: 'email-verifications',
    where: { token: { equals: token } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return res.docs[0] ?? null
}

export type CheckResult =
  | { ok: true; doc: EmailVerification }
  | { ok: false; reason: 'not-found' | 'expired' | 'cancelled'; triesLeft?: undefined }
  | { ok: false; reason: 'wrong'; triesLeft: number }

/** Checks a code. A wrong code uses up a try; the last wrong try cancels the code. */
export async function checkCode(
  payload: Payload,
  token: string,
  input: string,
  opts: { purpose: Purpose; now?: number },
): Promise<CheckResult> {
  const now = opts.now ?? Date.now()
  const doc = await byToken(payload, token)
  if (!doc || doc.purpose !== opts.purpose) return { ok: false, reason: 'not-found' }
  if (doc.status === 'cancelled') return { ok: false, reason: 'cancelled' }
  if (doc.status === 'verified') return { ok: false, reason: 'not-found' }
  if (new Date(doc.expiresAt).getTime() < now) return { ok: false, reason: 'expired' }

  const code = normalizeCode(input)
  if (code.length === 6 && sameHash(hashCode(doc.token, code), doc.codeHash)) {
    const updated = await payload.update({
      collection: 'email-verifications',
      id: doc.id,
      overrideAccess: true,
      data: { status: 'verified' },
    })
    return { ok: true, doc: updated }
  }

  const maxTries = RULES[doc.purpose].maxTries
  const tries = (doc.tries ?? 0) + 1
  await payload.update({
    collection: 'email-verifications',
    id: doc.id,
    overrideAccess: true,
    data: tries >= maxTries ? { tries, status: 'cancelled', pending: null } : { tries },
  })
  return tries >= maxTries ? { ok: false, reason: 'cancelled' } : { ok: false, reason: 'wrong', triesLeft: maxTries - tries }
}

export type ResendResult =
  | { ok: true; resendAfterSeconds: number }
  | { ok: false; error: 'too-soon' | 'rate-limited'; retryAfterSeconds: number }
  | { ok: false; error: 'not-found' | 'cancelled'; retryAfterSeconds?: undefined }

/** A fresh code for the same item: allowed after the resend delay and within the send limits. */
export async function resendCode(
  payload: Payload,
  token: string,
  opts: { purpose: Purpose; ip?: string | null; now?: number },
): Promise<ResendResult> {
  const now = opts.now ?? Date.now()
  const doc = await byToken(payload, token)
  if (!doc || doc.purpose !== opts.purpose || doc.status === 'verified') return { ok: false, error: 'not-found' }
  if (doc.status === 'cancelled') return { ok: false, error: 'cancelled' }
  const rules = RULES[doc.purpose]
  const wait = new Date(doc.lastSentAt).getTime() + rules.resendAfterMs - now
  if (wait > 0) return { ok: false, error: 'too-soon', retryAfterSeconds: Math.ceil(wait / 1000) }

  const limited = await hitLimits(payload, sendLimits(doc.email, opts.ip ?? null))
  if (!limited.ok) return { ok: false, error: 'rate-limited', retryAfterSeconds: limited.retryAfterSeconds }

  const code = generateCode()
  await payload.update({
    collection: 'email-verifications',
    id: doc.id,
    overrideAccess: true,
    data: {
      codeHash: hashCode(doc.token, code),
      expiresAt: new Date(now + rules.ttlMs).toISOString(),
      lastSentAt: new Date(now).toISOString(),
      tries: 0,
    },
  })
  await sendCodeEmail(doc.email, code, doc.purpose, doc.locale ?? 'en')
  return { ok: true, resendAfterSeconds: rules.resendAfterMs / 1000 }
}

/** Deletes items older than 24 hours (never-verified form data included) and used ones. */
export async function cleanupVerifications(payload: Payload, now = Date.now()) {
  await payload
    .delete({
      collection: 'email-verifications',
      overrideAccess: true,
      where: {
        or: [
          { createdAt: { less_than: new Date(now - KEEP_MS).toISOString() } },
          {
            and: [
              { status: { not_equals: 'pending' } },
              { updatedAt: { less_than: new Date(now - 3_600_000).toISOString() } },
            ],
          },
        ],
      },
    })
    .catch((err) => payload.logger.warn({ err }, 'email-verifications cleanup failed'))
}

/** Removes an item (after its form was completed). */
export async function deleteVerification(payload: Payload, id: number) {
  await payload.delete({ collection: 'email-verifications', id, overrideAccess: true }).catch(() => undefined)
}
