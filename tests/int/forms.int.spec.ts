import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { z } from 'zod'

import { f, withPhone } from '@/lib/forms/fields'
import { normalizePhone } from '@/lib/forms/phone'
import { formLimits, guardSubmission, MIN_FILL_MS } from '@/lib/forms/protect'
import { hitLimits, resetLimits } from '@/lib/forms/rate-limit'
import { completeSubmission } from '@/lib/forms/submit'
import type { FormDefinition } from '@/lib/forms/types'
import { renderEmail } from '@/lib/mail/layout'
import { setMailTransportForTests } from '@/lib/mail/transport'
import config from '@/payload.config'

import { deleteMailsTo, waitForMail } from '../helpers/mailpit'

/** Stage 2 form foundation: phone rules, protection, lead first and email second (Mailpit). */
let payload: Payload
const RECIPIENT = 'forms-int@chargeplus.test'
const VISITOR = 'visitor-int@example.com'
const leadIds: number[] = []

const schema = withPhone(
  z.object({
    name: f.name(),
    email: f.email(),
    phoneCountry: f.phoneCountry(),
    phone: f.phone(),
    message: f.message(),
  }),
)
type Data = z.output<typeof schema>

const def: FormDefinition<typeof schema> = {
  id: 'int-test',
  schema,
  emailOf: (d) => d.email,
  toLead: (d) => ({ source: 'contact', name: d.name, email: d.email, phone: d.phone, message: d.message }),
  recipients: async () => [RECIPIENT],
  notification: (d, meta, id) => ({
    subject: `Int test lead ${id}`,
    title: 'Test lead',
    rows: [
      ['Name', d.name],
      ['Phone', d.phone],
      ['Page', meta.pageUrl],
    ],
    message: { label: 'Message', text: d.message },
  }),
}
const meta = {
  locale: 'en' as const,
  pageUrl: 'http://localhost:3000/en/contact',
  ip: '203.0.113.9',
  ipCountry: 'EG',
  emailVerified: false,
}
const valid = { name: 'Mona Adel', email: ' Visitor-Int@Example.com ', phoneCountry: 'EG', phone: '٠١٠٠ ١٢٣ ٤٥٦٧', message: 'Hello' }

describe('phone numbers', () => {
  it('normalizes Egyptian, Saudi and Emirati numbers to international format', () => {
    expect(normalizePhone('0100 123 4567', 'EG')).toBe('+201001234567')
    expect(normalizePhone('٠١٠٠١٢٣٤٥٦٧', 'EG')).toBe('+201001234567')
    expect(normalizePhone('050 123 4567', 'SA')).toBe('+966501234567')
    expect(normalizePhone('050 123 4567', 'AE')).toBe('+971501234567')
    // An explicit +code wins over the picker.
    expect(normalizePhone('00971 50 123 4567', 'EG')).toBe('+971501234567')
    expect(normalizePhone('12345', 'EG')).toBeNull()
  })

  it('schema checks the phone and lower-cases the email', () => {
    const ok = schema.safeParse(valid)
    expect(ok.success && ok.data).toMatchObject({ phone: '+201001234567', email: 'visitor-int@example.com' })
    const bad = schema.safeParse({ ...valid, phone: '123' })
    expect(bad.success).toBe(false)
    expect(bad.error?.issues[0]).toMatchObject({ path: ['phone'], message: 'phone' })
    expect(schema.safeParse({ ...valid, email: 'nope' }).error?.issues[0]?.message).toBe('email')
  })
})

describe('email layout', () => {
  it('renders Arabic right-to-left and escapes values', () => {
    const { html, text } = renderEmail({ locale: 'ar', title: 'رمز التحقق', rows: [['x', '<b>']] })
    expect(html).toContain('dir="rtl"')
    expect(html).toContain('&lt;b&gt;')
    expect(text).toContain('x: <b>')
  })
})

describe('form foundation', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    await deleteMailsTo(RECIPIENT)
  })

  afterAll(async () => {
    setMailTransportForTests(null)
    if (leadIds.length) {
      await payload.delete({ collection: 'leads', where: { id: { in: leadIds } }, overrideAccess: true })
    }
    await resetLimits(payload, formLimits('int-test', '203.0.113.9').map((l) => l.key))
  })

  it('refuses honeypot, too-fast and too-many submissions', async () => {
    const limits = formLimits('int-test', '203.0.113.9')
    await resetLimits(payload, limits.map((l) => l.key))
    const now = Date.now()
    const human = { startedAt: now - MIN_FILL_MS - 1000 }

    expect(await guardSubmission(payload, { guard: { ...human, honeypot: 'http://spam' }, ip: meta.ip, limits })).toEqual({
      ok: false,
      silent: true,
    })
    expect(await guardSubmission(payload, { guard: { startedAt: now - 500 }, ip: meta.ip, limits })).toMatchObject({
      error: 'too-fast',
    })
    expect(await guardSubmission(payload, { guard: {}, ip: meta.ip, limits })).toMatchObject({ error: 'too-fast' })

    for (let i = 0; i < 5; i++) {
      expect(await guardSubmission(payload, { guard: human, ip: meta.ip, limits })).toEqual({ ok: true })
    }
    const sixth = await guardSubmission(payload, { guard: human, ip: meta.ip, limits })
    expect(sixth).toMatchObject({ ok: false, error: 'rate-limited' })
    expect((sixth as { retryAfterSeconds: number }).retryAfterSeconds).toBeGreaterThan(0)
  })

  it('counts concurrent hits atomically', async () => {
    const key = `int-test:concurrent:${Date.now()}`
    const results = await Promise.all(
      Array.from({ length: 10 }, () => hitLimits(payload, [{ key, max: 3, windowSeconds: 60 }])),
    )
    expect(results.filter((r) => r.ok)).toHaveLength(3)
    await resetLimits(payload, [key])
  })

  it('saves the lead, then emails the recipient with Reply-To set to the visitor', async () => {
    const data = schema.parse(valid) as Data
    const started = new Date(Date.now() - 1000)
    const { leadId, notified } = await completeSubmission(payload, def, data, meta)
    leadIds.push(leadId)
    expect(notified).toBe(true)

    const mail = await waitForMail(RECIPIENT, { subject: new RegExp(`Int test lead ${leadId}`), after: started })
    expect(mail.ReplyTo[0]?.Address).toBe(VISITOR)
    expect(mail.Text).toContain('+201001234567')

    const lead = await payload.findByID({ collection: 'leads', id: leadId, overrideAccess: true })
    expect(lead).toMatchObject({
      source: 'contact',
      email: VISITOR,
      locale: 'en',
      ipCountry: 'EG',
      pageUrl: meta.pageUrl,
      notification: { status: 'sent', sentTo: RECIPIENT },
    })
  })

  it('keeps and flags the lead when the email fails', async () => {
    setMailTransportForTests({
      sendMail: async () => {
        throw new Error('SMTP down')
      },
    } as never)
    const { leadId, notified } = await completeSubmission(payload, def, schema.parse(valid) as Data, meta)
    leadIds.push(leadId)
    setMailTransportForTests(null)
    expect(notified).toBe(false)
    const lead = await payload.findByID({ collection: 'leads', id: leadId, overrideAccess: true })
    expect(lead.notification).toMatchObject({ status: 'failed', error: 'SMTP down' })
  })
})
