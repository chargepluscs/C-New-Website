import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { quizForm } from '@/lib/forms/definitions/quiz'
import { quizSchema } from '@/lib/forms/schemas/quiz'
import { completeSubmission } from '@/lib/forms/submit'
import type { FormDefinition } from '@/lib/forms/types'
import { QUESTION_IDS, QUIZ_VERSION } from '@/lib/health-check/quiz'
import config from '@/payload.config'

import { deleteMailsTo, waitForMail } from '../helpers/mailpit'

/** Stage 11: the IT health check report form. The server scores the answers itself. */
let payload: Payload
const VISITOR = 'quiz-visitor-int@example.com'
const leadIds: number[] = []

const answers: Record<string, number> = { ...Object.fromEntries(QUESTION_IDS.map((id) => [id, 3])), q1: 0, q2: 1, q9: 1, q10: 2 }
const meta = { locale: 'en' as const, pageUrl: 'http://localhost:3000/en/it-health-check', ip: '203.0.113.31', ipCountry: 'EG', emailVerified: true }

describe('IT health check report form', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    await deleteMailsTo(VISITOR)
  })
  afterAll(async () => {
    if (leadIds.length) await payload.delete({ collection: 'leads', where: { id: { in: leadIds } }, overrideAccess: true })
  })

  it('needs all 12 answers, each 0–3, and nothing else', () => {
    const base = { name: 'Mona Adel', email: VISITOR }
    expect(quizSchema.safeParse({ ...base, answers }).success).toBe(true)
    const { q12: _drop, ...eleven } = answers
    expect(quizSchema.safeParse({ ...base, answers: eleven }).success).toBe(false)
    expect(quizSchema.safeParse({ ...base, answers: { ...answers, q3: 7 } }).success).toBe(false)
    expect(quizSchema.safeParse({ ...base, answers: { ...answers, total: 100 } }).success).toBe(false)
  })

  it('a score sent from the browser is ignored: the lead and report hold the server score', async () => {
    // A tampered request: extra keys are stripped by the form's schema before anything is saved.
    const parsed = quizSchema.parse({ name: 'Mona Adel', email: VISITOR, company: 'Delta Clinics', companySize: '11-25', answers, score: 100 })
    expect(parsed).not.toHaveProperty('score')
    const after = new Date(Date.now() - 1000)
    const { leadId, result } = await completeSubmission(payload, quizForm as FormDefinition, parsed, meta)
    leadIds.push(leadId)

    // backup 17, security 100, devices 100, network 100, support 50, continuity 100 → 78
    expect(result).toEqual({
      leadId,
      total: 78,
      band: 'steady',
      areas: { backup: 17, security: 100, devices: 100, network: 100, support: 50, continuity: 100 },
      priorities: ['backup', 'support'],
    })
    const lead = await payload.findByID({ collection: 'leads', id: leadId, depth: 0, overrideAccess: true })
    expect(lead).toMatchObject({
      source: 'quiz',
      quizScore: 78,
      quizBand: 'steady',
      quizVersion: QUIZ_VERSION,
      company: 'Delta Clinics',
      companySize: '11-25',
      emailVerified: true,
    })
    expect(lead.quizAnswers).toMatchObject({ answers, priorities: ['backup', 'support'] })

    // The visitor gets the full report by email.
    const report = await waitForMail(VISITOR, { after, subject: /IT health check: 78\/100/ })
    expect(report.Text).toContain('Backup and recovery: 17/100')
    expect(report.Text).toContain('Set up automatic backups')
  })
})
