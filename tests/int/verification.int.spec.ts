import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { z } from 'zod'

import { f, withPhone } from '@/lib/forms/fields'
import { type CookieJar, confirmSubmission, startSubmission } from '@/lib/forms/flow'
import { MIN_FILL_MS } from '@/lib/forms/protect'
import { resetLimits } from '@/lib/forms/rate-limit'
import { forms } from '@/lib/forms/registry'
import type { FormDefinition } from '@/lib/forms/types'
import {
  checkCode,
  cleanupVerifications,
  KEEP_MS,
  normalizeCode,
  resendCode,
  sendLimits,
  startVerification,
} from '@/lib/verification/codes'
import { isRemembered, REMEMBER_COOKIE, rememberValue } from '@/lib/verification/remember'
import config from '@/payload.config'

import { codeIn, deleteMailsTo, waitForMail } from '../helpers/mailpit'

/** Stage 3: email codes (§8.1 H) for visitors' forms and admin recipient addresses. */
let payload: Payload
const stamp = Date.now()
const addr = (n: string) => `code-${n}-${stamp}@example.com`
const IP = '198.51.100.7'
const leadIds: number[] = []
const recipientIds: number[] = []

const latestCode = async (email: string, after = new Date(Date.now() - 2000)) =>
  codeIn(await waitForMail(email, { after, subject: /code|رمز/ }))

// After every describe block (they all create test data).
afterAll(async () => {
  await payload.delete({ collection: 'email-verifications', where: { email: { like: `-${stamp}@` } }, overrideAccess: true })
  if (leadIds.length) await payload.delete({ collection: 'leads', where: { id: { in: leadIds } }, overrideAccess: true })
  if (recipientIds.length) {
    await payload.delete({ collection: 'recipient-emails', where: { id: { in: recipientIds } }, overrideAccess: true })
  }
})

describe('verification codes', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })


  it('normalizes typed codes (Arabic-Indic digits, spaces)', () => {
    expect(normalizeCode('١٢٣ ٤٥٦')).toBe('123456')
    expect(normalizeCode('12-34-56')).toBe('123456')
  })

  it('emails a 6-digit code, stores only its hash and accepts it once', async () => {
    const email = addr('ok')
    const r = await startVerification(payload, { purpose: 'form', email, locale: 'ar', ip: IP })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    const mail = await waitForMail(email)
    const code = codeIn(mail)!
    expect(code).toMatch(/^\d{6}$/)
    expect(mail.HTML).toContain('dir="rtl"') // the visitor's language

    const stored = (await payload.find({ collection: 'email-verifications', where: { token: { equals: r.token } }, overrideAccess: true })).docs[0]!
    expect(stored.codeHash).toMatch(/^[0-9a-f]{64}$/)
    expect(JSON.stringify(stored)).not.toContain(`"${code}"`)

    const wrong = String((Number(code) + 1) % 1_000_000).padStart(6, '0')
    expect(await checkCode(payload, r.token, wrong, { purpose: 'form' })).toEqual({ ok: false, reason: 'wrong', triesLeft: 4 })
    // Purposes don't mix: a form token is unknown to the recipient check.
    expect((await checkCode(payload, r.token, code, { purpose: 'recipient' })).ok).toBe(false)
    expect((await checkCode(payload, r.token, code, { purpose: 'form' })).ok).toBe(true)
    expect((await checkCode(payload, r.token, code, { purpose: 'form' })).ok).toBe(false)
  })

  it('expires after 10 minutes', async () => {
    const email = addr('exp')
    const r = await startVerification(payload, { purpose: 'form', email, now: Date.now() - 11 * 60_000 })
    if (!r.ok) throw new Error('not started')
    const code = await latestCode(email, new Date(Date.now() - 5000))
    expect(await checkCode(payload, r.token, code!, { purpose: 'form' })).toEqual({ ok: false, reason: 'expired' })
  })

  it('cancels the code after 5 wrong tries', async () => {
    const email = addr('tries')
    const r = await startVerification(payload, { purpose: 'form', email })
    if (!r.ok) throw new Error('not started')
    const code = (await latestCode(email))!
    const wrong = code === '000000' ? '111111' : '000000'
    for (const left of [4, 3, 2, 1]) {
      expect(await checkCode(payload, r.token, wrong, { purpose: 'form' })).toMatchObject({ reason: 'wrong', triesLeft: left })
    }
    expect(await checkCode(payload, r.token, wrong, { purpose: 'form' })).toEqual({ ok: false, reason: 'cancelled' })
    expect(await checkCode(payload, r.token, code, { purpose: 'form' })).toEqual({ ok: false, reason: 'cancelled' })
  })

  it('allows a resend after 60 seconds; the new code replaces the old one', async () => {
    const email = addr('resend')
    const r = await startVerification(payload, { purpose: 'form', email })
    if (!r.ok) throw new Error('not started')
    const first = (await latestCode(email))!
    expect(await resendCode(payload, r.token, { purpose: 'form' })).toMatchObject({ ok: false, error: 'too-soon' })

    const after = new Date()
    expect(await resendCode(payload, r.token, { purpose: 'form', now: Date.now() + 61_000 })).toMatchObject({ ok: true })
    const second = (await latestCode(email, after))!
    if (first !== second) {
      expect((await checkCode(payload, r.token, first, { purpose: 'form', now: Date.now() + 61_000 })).ok).toBe(false)
    }
    expect((await checkCode(payload, r.token, second, { purpose: 'form', now: Date.now() + 61_000 })).ok).toBe(true)
  })

  it('sends at most 3 codes per address per hour', async () => {
    const email = addr('limit')
    await resetLimits(payload, sendLimits(email, null).map((l) => l.key))
    for (let i = 0; i < 3; i++) expect((await startVerification(payload, { purpose: 'form', email })).ok).toBe(true)
    expect(await startVerification(payload, { purpose: 'form', email })).toMatchObject({ ok: false, error: 'rate-limited' })
    await resetLimits(payload, sendLimits(email, null).map((l) => l.key))
  })

  it('deletes unverified items after 24 hours', async () => {
    const email = addr('old')
    const r = await startVerification(payload, { purpose: 'form', email, pending: { data: { secret: 1 } } })
    if (!r.ok) throw new Error('not started')
    await cleanupVerifications(payload, Date.now() + KEEP_MS + 60_000)
    const left = await payload.find({ collection: 'email-verifications', where: { token: { equals: r.token } }, overrideAccess: true })
    expect(left.totalDocs).toBe(0)
  })

  it('remembers a verified email for 30 days, signed', () => {
    const v = rememberValue('A@Example.com')
    expect(isRemembered(v, 'a@example.com')).toBe(true)
    expect(isRemembered(v, 'b@example.com')).toBe(false)
    expect(isRemembered(v, 'a@example.com', Date.now() + 31 * 86_400_000)).toBe(false)
    expect(isRemembered(v.replace(/.$/, (c) => (c === 'A' ? 'B' : 'A')), 'a@example.com')).toBe(false)
    expect(isRemembered(undefined, 'a@example.com')).toBe(false)
  })
})

describe('visitor form flow', () => {
  const RECIPIENT = `flow-recipient-${stamp}@chargeplus.test`
  const schema = withPhone(
    z.object({ name: f.name(), email: f.email(), phone: f.phone(), message: f.message() }),
  )
  const def: FormDefinition<typeof schema> = {
    id: 'int-flow',
    schema,
    emailOf: (d) => d.email,
    toLead: (d) => ({ source: 'contact', name: d.name, email: d.email, phone: d.phone, message: d.message }),
    recipients: async () => [RECIPIENT],
    notification: (d, _m, id) => ({ subject: `Flow lead ${id}`, title: 'Lead', rows: [['Name', d.name]] }),
  }
  const ctx = { locale: 'en' as const, pageUrl: 'http://localhost:3000/en/contact', ip: IP, ipCountry: null }
  const guard = () => ({ startedAt: Date.now() - MIN_FILL_MS - 500 })
  const jar = (): CookieJar & { values: Record<string, string> } => {
    const values: Record<string, string> = {}
    return { values, get: (n) => values[n], set: (n, v) => void (values[n] = v) }
  }
  const values = (email: string) => ({ name: 'Omar Said', email, phone: '01001234567', message: 'Hi' })

  beforeAll(async () => {
    payload ??= await getPayload({ config: await config })
    forms[def.id] = def as FormDefinition
    await resetLimits(payload, [`form:int-flow:ip:${IP}:10m`, `form:int-flow:ip:${IP}:1d`, `code:ip:${IP}`, `verify:ip:${IP}`])
    await deleteMailsTo(RECIPIENT)
  })

  it('keeps the submission pending until the emailed code is entered', async () => {
    const email = addr('visitor')
    const cookies = jar()
    const started = await startSubmission(payload, def as FormDefinition, values(email), guard(), ctx, cookies)
    expect(started).toMatchObject({ status: 'code', email })
    if (started.status !== 'code') return
    expect((await payload.find({ collection: 'leads', where: { email: { equals: email } }, overrideAccess: true })).totalDocs).toBe(0)

    const code = (await latestCode(email))!
    expect(await confirmSubmission(payload, started.token, code, { ip: IP }, cookies)).toMatchObject({ status: 'done', leadId: expect.any(Number) })

    const leads = await payload.find({ collection: 'leads', where: { email: { equals: email } }, overrideAccess: true })
    expect(leads.totalDocs).toBe(1)
    leadIds.push(leads.docs[0]!.id)
    expect(leads.docs[0]).toMatchObject({ emailVerified: true, phone: '+201001234567', notification: { status: 'sent' } })
    const mail = await waitForMail(RECIPIENT, { subject: new RegExp(`Flow lead ${leads.docs[0]!.id}`) })
    expect(mail.ReplyTo[0]?.Address).toBe(email)
    // The waiting submission is gone once completed.
    expect((await payload.find({ collection: 'email-verifications', where: { token: { equals: started.token } }, overrideAccess: true })).totalDocs).toBe(0)

    // Same browser, same email: no second code.
    expect(cookies.values[REMEMBER_COOKIE]).toBeTruthy()
    expect(await startSubmission(payload, def as FormDefinition, values(email), guard(), ctx, cookies)).toMatchObject({ status: 'done', leadId: expect.any(Number) })
    const again = await payload.find({ collection: 'leads', where: { email: { equals: email } }, overrideAccess: true })
    leadIds.push(...again.docs.map((d) => d.id))
    expect(again.totalDocs).toBe(2)
  })

  it('5 wrong codes cancel the submission and no lead is made', async () => {
    const email = addr('wrong5')
    const started = await startSubmission(payload, def as FormDefinition, values(email), guard(), ctx, jar())
    if (started.status !== 'code') throw new Error('expected a code step')
    const code = (await latestCode(email))!
    const wrong = code === '999999' ? '888888' : '999999'
    for (let i = 0; i < 4; i++) {
      expect(await confirmSubmission(payload, started.token, wrong, { ip: IP }, jar())).toMatchObject({ error: 'wrong-code' })
    }
    expect(await confirmSubmission(payload, started.token, wrong, { ip: IP }, jar())).toMatchObject({ error: 'code-cancelled' })
    expect(await confirmSubmission(payload, started.token, code, { ip: IP }, jar())).toMatchObject({ error: 'code-cancelled' })
    expect((await payload.find({ collection: 'leads', where: { email: { equals: email } }, overrideAccess: true })).totalDocs).toBe(0)
  })
})

describe('recipient addresses', () => {
  beforeAll(async () => {
    payload ??= await getPayload({ config: await config })
  })

  it('a new address is pending with a code sent; the status cannot be set by hand', async () => {
    const email = addr('recipient')
    const after = new Date()
    const doc = await payload.create({ collection: 'recipient-emails', data: { email, label: 'Test' }, overrideAccess: true })
    recipientIds.push(doc.id)
    expect(doc.status).toBe('pending')
    expect(doc.log?.[0]?.action).toContain('added')
    expect(await latestCode(email, after)).toMatch(/^\d{6}$/)

    const forced = await payload.update({ collection: 'recipient-emails', id: doc.id, data: { status: 'verified' }, overrideAccess: true })
    expect(forced.status).toBe('pending')

    // Pending addresses can't be picked as form recipients.
    await expect(
      payload.updateGlobal({ slug: 'site-settings', data: { formRecipients: { serviceRequests: [doc.id] } }, overrideAccess: true, context: { disableRevalidate: true } }),
    ).rejects.toThrow()
  })

  it('the right code verifies it; changing the address makes it pending again', async () => {
    const email = addr('recipient2')
    const after = new Date()
    const doc = await payload.create({ collection: 'recipient-emails', data: { email }, overrideAccess: true })
    recipientIds.push(doc.id)
    const code = (await latestCode(email, after))!
    const pending = (await payload.find({ collection: 'email-verifications', where: { recipient: { equals: doc.id } }, overrideAccess: true })).docs[0]!
    expect((await checkCode(payload, pending.token, code, { purpose: 'recipient' })).ok).toBe(true)
    const verified = await payload.update({
      collection: 'recipient-emails',
      id: doc.id,
      data: {},
      overrideAccess: true,
      context: { recipientVerified: { by: 'int-test' } },
    })
    expect(verified).toMatchObject({ status: 'verified', verifiedBy: 'int-test' })
    // A verified address can be picked as a form recipient.
    const before = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
    const saved = await payload.updateGlobal({
      slug: 'site-settings',
      data: { formRecipients: { serviceRequests: [doc.id] } },
      context: { disableRevalidate: true },
      depth: 0,
    })
    expect(saved.formRecipients?.serviceRequests).toEqual([doc.id])
    await payload.updateGlobal({
      slug: 'site-settings',
      data: { formRecipients: { serviceRequests: before.formRecipients?.serviceRequests ?? [] } },
      context: { disableRevalidate: true },
    })

    const changed = await payload.update({ collection: 'recipient-emails', id: doc.id, data: { email: addr('recipient3') }, overrideAccess: true })
    expect(changed.status).toBe('pending')
    expect(changed.verifiedAt).toBeFalsy()
    expect(changed.log?.map((l) => l.action)).toEqual([expect.stringContaining('added'), 'verified with code', expect.stringContaining('changed')])
  })
})
