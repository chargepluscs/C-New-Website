import type { Payload } from 'payload'

import { absoluteUrl } from '@/lib/site'

import { governorateLabel } from '../egypt'
import { assessmentRecipients } from '../recipients'
import { type AssessmentData, assessmentSchema } from '../schemas/assessment'
import { assessmentLabels as L, labelList } from '../staff-labels'
import type { FormDefinition } from '../types'

/** The visitor's own health-check lead (same email), if the ID they carried over is one. */
async function quizLead(payload: Payload, d: AssessmentData): Promise<number | null> {
  if (!d.quizLeadId) return null
  try {
    const lead = await payload.findByID({ collection: 'leads', id: d.quizLeadId, depth: 0, overrideAccess: true })
    return lead.source === 'quiz' && lead.email === d.email ? lead.id : null
  } catch {
    return null
  }
}

const autoReply = {
  en: {
    subject: 'Your free IT assessment request | Charge+',
    title: "Thanks, we've got your request",
    hi: (name: string) => `Hi ${name},`,
    body: 'Thank you for booking a free IT assessment with Charge+. An engineer will contact you within one working day to agree a time for a 1–2 hour visit (on site or remote). After the visit you get a short written report with priorities. There is no obligation.',
  },
  ar: {
    subject: 'طلب التقييم المجاني لتقنية المعلومات | تشارج بلس',
    title: 'شكرًا لك، وصلنا طلبك',
    hi: (name: string) => `مرحبًا ${name}،`,
    body: 'شكرًا لحجزك تقييمًا مجانيًا لتقنية المعلومات مع تشارج بلس. سيتواصل معك أحد مهندسينا خلال يوم عمل واحد للاتفاق على موعد زيارة من ساعة إلى ساعتين (في موقعك أو عن بُعد). بعد الزيارة تحصل على تقرير مكتوب قصير بالأولويات، دون أي التزام.',
  },
}

/**
 * Free IT assessment → Leads (source "assessment") → SiteSettings → Form recipients → Free IT
 * assessment (else the contact recipients).
 */
export const assessmentForm: FormDefinition<typeof assessmentSchema> = {
  id: 'assessment',
  schema: assessmentSchema,
  emailOf: (d) => d.email,
  toLead: async (d, _meta, payload) => ({
    source: 'assessment',
    name: d.name,
    jobTitle: d.jobTitle || null,
    company: d.company,
    email: d.email,
    phone: d.phone,
    companySize: d.companySize,
    governorate: d.governorate || null,
    industry: d.industry || null,
    sites: d.sites || null,
    itSupport: d.itSupport || null,
    devices: d.devices || null,
    servers: d.servers || null,
    painPoints: d.painPoints,
    message: d.notes || null,
    preferredContact: d.preferredContact,
    bestTime: d.bestTime || null,
    visitType: d.visitType,
    relatedLead: await quizLead(payload, d),
  }),
  recipients: (payload) => assessmentRecipients(payload),
  notification: async (d, meta, leadId, payload) => {
    const fromQuiz = await quizLead(payload, d)
    return {
      subject: `Free IT assessment: ${d.company} (${d.companySize} staff) – lead ${leadId}`,
      title: `Free IT assessment request from ${d.company}`,
      rows: [
        ['Company', d.company],
        ['Industry', d.industry ? L.industry[d.industry] : null],
        ['Employees', d.companySize],
        ['Sites / branches', d.sites || null],
        ['Governorate / city', d.governorate ? governorateLabel[d.governorate] : null],
        ['IT looked after by', d.itSupport ? L.itSupport[d.itSupport] : null],
        ['Computers and laptops', d.devices || null],
        ['Servers on site', d.servers ? L.servers[d.servers] : null],
        ["What's bothering them", labelList(d.painPoints, L.painPoints)],
        ['Name', d.name],
        ['Job title', d.jobTitle || null],
        ['Email', `${d.email}${meta.emailVerified ? ' (verified)' : ''}`],
        ['Mobile', d.phone],
        ['Preferred contact', L.contact[d.preferredContact]],
        ['Best time', d.bestTime ? L.bestTime[d.bestTime] : null],
        ['Visit', L.visitType[d.visitType]],
        ['Health check', fromQuiz ? absoluteUrl(`/admin/collections/leads/${fromQuiz}`) : null],
        ['Language', meta.locale === 'ar' ? 'Arabic' : 'English'],
        ['Country (from IP)', meta.ipCountry],
        ['Page', meta.pageUrl],
        ['Lead in the admin', absoluteUrl(`/admin/collections/leads/${leadId}`)],
      ],
      message: d.notes ? { label: 'Anything else', text: d.notes } : undefined,
    }
  },
  result: (d, leadId) => ({ leadId, company: d.company }),
  autoReply: async (payload, d, meta) => {
    const s = await payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true })
    if (s.formRecipients?.assessmentAutoReply === false) return null
    const t = autoReply[meta.locale]
    return { subject: t.subject, title: t.title, paragraphs: [t.hi(d.name), t.body] }
  },
}
