import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { assessmentForm } from '@/lib/forms/definitions/assessment'
import { ASSESSMENT_STEPS, assessmentSchema } from '@/lib/forms/schemas/assessment'
import { completeSubmission } from '@/lib/forms/submit'
import type { FormDefinition } from '@/lib/forms/types'
import config from '@/payload.config'

import { deleteMailsTo, waitForMail } from '../helpers/mailpit'

/** Stage 10: the free IT assessment form (schema per step, lead fields, emails). */
let payload: Payload
const RECIPIENT = 'assessment-int@chargeplus.test'
const VISITOR = 'assessment-visitor-int@example.com'
const leadIds: number[] = []
let recipientId: number
let previous: { assessment: number[]; autoReply: boolean }

const valid = {
  company: 'Nile Textiles',
  industry: 'manufacturing',
  companySize: '26-50',
  sites: '2-3',
  governorate: '10th-of-ramadan',
  itSupport: 'in-house',
  devices: '26-50',
  servers: 'yes',
  painPoints: ['backups', 'slow-network'],
  notes: 'Our backup drive failed last month.',
  name: 'Hany Fawzy',
  jobTitle: 'Operations manager',
  email: VISITOR,
  phone: '0122 345 6789',
  preferredContact: 'call',
  bestTime: 'morning',
  visitType: 'on-site',
}
const meta = {
  locale: 'ar' as const,
  pageUrl: 'http://localhost:3000/ar/free-it-assessment',
  ip: '203.0.113.21',
  ipCountry: 'EG',
  emailVerified: true,
}

describe('free IT assessment schema', () => {
  it('accepts a full answer and normalizes the phone', () => {
    const r = assessmentSchema.safeParse(valid)
    expect(r.success && r.data).toMatchObject({ phone: '+201223456789', painPoints: ['backups', 'slow-network'] })
  })

  it('needs only company, size, name, email and mobile', () => {
    const r = assessmentSchema.safeParse({
      company: 'X Co',
      companySize: '1-10',
      name: 'Sara Ali',
      email: 'sara@example.com',
      phone: '01001234567',
    })
    expect(r.success && r.data).toMatchObject({ preferredContact: 'whatsapp', visitType: 'either', painPoints: [] })
    const missing = assessmentSchema.safeParse({ ...valid, company: '', companySize: '' })
    const paths = missing.error?.issues.map((i) => i.path[0])
    expect(paths).toEqual(expect.arrayContaining(['company', 'companySize']))
  })

  it('each step lists real fields, and every field is in a step', () => {
    const keys = Object.keys(valid)
    const stepped = ASSESSMENT_STEPS.flat()
    expect(stepped.sort()).toEqual(keys.sort())
  })

  it('refuses unknown choices and ignores a bad quiz lead ID', () => {
    expect(assessmentSchema.safeParse({ ...valid, painPoints: ['hacked'] }).success).toBe(false)
    expect(assessmentSchema.safeParse({ ...valid, visitType: 'moon' }).success).toBe(false)
    const r = assessmentSchema.safeParse({ ...valid, quizLeadId: 'abc' })
    expect(r.success && r.data.quizLeadId).toBeUndefined()
  })
})

describe('free IT assessment submission', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    await deleteMailsTo(RECIPIENT)
    await deleteMailsTo(VISITOR)
    const found = await payload.find({ collection: 'recipient-emails', where: { email: { equals: RECIPIENT } }, limit: 1 })
    const doc =
      found.docs[0] ??
      (await payload.create({ collection: 'recipient-emails', data: { email: RECIPIENT, label: 'int' }, context: { skipCode: true } }))
    if (doc.status !== 'verified') {
      await payload.update({ collection: 'recipient-emails', id: doc.id, data: {}, context: { recipientVerified: { by: 'int' } } })
    }
    recipientId = doc.id
    const s = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
    previous = {
      assessment: (s.formRecipients?.assessment ?? []).map((r) => (typeof r === 'object' ? r.id : r)),
      autoReply: s.formRecipients?.assessmentAutoReply ?? true,
    }
    await payload.updateGlobal({
      slug: 'site-settings',
      data: { formRecipients: { assessment: [recipientId], assessmentAutoReply: true } },
      context: { disableRevalidate: true },
    })
  })

  afterAll(async () => {
    await payload.updateGlobal({
      slug: 'site-settings',
      data: { formRecipients: { assessment: previous.assessment, assessmentAutoReply: previous.autoReply } },
      context: { disableRevalidate: true },
    })
    if (leadIds.length) {
      await payload.delete({ collection: 'leads', where: { id: { in: leadIds } }, overrideAccess: true })
    }
  })

  it('saves every answer on the lead, links the health check, emails staff and the visitor', async () => {
    const quiz = await payload.create({
      collection: 'leads',
      overrideAccess: true,
      data: { source: 'quiz', name: 'Hany Fawzy', email: VISITOR, quizScore: 41 },
    })
    leadIds.push(quiz.id)
    const after = new Date(Date.now() - 1000)
    const data = assessmentSchema.parse({ ...valid, quizLeadId: quiz.id })
    const { leadId, notified, result } = await completeSubmission(payload, assessmentForm as FormDefinition, data, meta)
    leadIds.push(leadId)
    expect(notified).toBe(true)
    expect(result).toEqual({ leadId, company: 'Nile Textiles' })

    const lead = await payload.findByID({ collection: 'leads', id: leadId, depth: 0, overrideAccess: true })
    expect(lead).toMatchObject({
      source: 'assessment',
      company: 'Nile Textiles',
      companySize: '26-50',
      industry: 'manufacturing',
      sites: '2-3',
      governorate: '10th-of-ramadan',
      itSupport: 'in-house',
      devices: '26-50',
      servers: 'yes',
      painPoints: ['backups', 'slow-network'],
      message: 'Our backup drive failed last month.',
      jobTitle: 'Operations manager',
      phone: '+201223456789',
      preferredContact: 'call',
      bestTime: 'morning',
      visitType: 'on-site',
      relatedLead: quiz.id,
      emailVerified: true,
      locale: 'ar',
      notification: { status: 'sent', sentTo: RECIPIENT },
    })

    const staff = await waitForMail(RECIPIENT, { after, subject: /Free IT assessment: Nile Textiles/ })
    expect(staff.ReplyTo[0]?.Address).toBe(VISITOR)
    expect(staff.Text).toContain('10th of Ramadan')
    expect(staff.Text).toContain('Backups, Slow network or Wi-Fi')
    const reply = await waitForMail(VISITOR, { after, subject: /تقييم/ })
    expect(reply.HTML).toContain('dir="rtl"')
  })

  it("doesn't link a health check that belongs to someone else", async () => {
    const other = await payload.create({
      collection: 'leads',
      overrideAccess: true,
      data: { source: 'quiz', name: 'Someone', email: 'someone-else@example.com' },
    })
    leadIds.push(other.id)
    const data = assessmentSchema.parse({ ...valid, quizLeadId: other.id })
    const { leadId } = await completeSubmission(payload, assessmentForm as FormDefinition, data, meta)
    leadIds.push(leadId)
    const lead = await payload.findByID({ collection: 'leads', id: leadId, depth: 0, overrideAccess: true })
    expect(lead.relatedLead ?? null).toBeNull()
  })
})
