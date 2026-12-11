import { ar } from '@/lib/health-check/ar'
import { en } from '@/lib/health-check/en'
import { AREAS, QUESTIONS, QUIZ_VERSION } from '@/lib/health-check/quiz'
import { scoreQuiz } from '@/lib/health-check/score'
import { absoluteUrl } from '@/lib/site'

import { assessmentRecipients } from '../recipients'
import { type QuizData, quizSchema } from '../schemas/quiz'
import type { FormDefinition } from '../types'

const copies = { en, ar }

/** "Backup and recovery 17 · Security 67 · …" */
const areaLine = (areas: Record<string, number>) =>
  AREAS.map((a) => `${en.areas[a.id].title} ${areas[a.id]}`).join(' · ')

const report = {
  en: {
    subject: (score: number) => `Your IT health check: ${score}/100 | Charge+`,
    title: 'Your IT health check report',
    hi: (name: string) => `Hi ${name},`,
    score: (score: number, band: string) => `Your score: ${score}/100 (${band}).`,
    areas: 'By area:',
    top: 'Your top priorities:',
    next: 'Want an engineer to look at these with you? Book a free IT assessment or message us on WhatsApp.',
  },
  ar: {
    subject: (score: number) => `فحص تقنية المعلومات: ${score}/100 | تشارج بلس`,
    title: 'تقرير فحص تقنية المعلومات',
    hi: (name: string) => `مرحبًا ${name}،`,
    score: (score: number, band: string) => `نتيجتك: ${score}/100 (${band}).`,
    areas: 'حسب الجانب:',
    top: 'أهم أولوياتك:',
    next: 'هل تريد أن يراجعها معك أحد مهندسينا؟ احجز تقييمًا مجانيًا لتقنية المعلومات أو راسلنا على واتساب.',
  },
}

const score = (d: QuizData) => scoreQuiz(d.answers)

/**
 * IT health check → Leads (source "quiz", score recomputed here) → the assessment recipients get a
 * summary; the visitor gets the full report by email (the email they just confirmed).
 */
export const quizForm: FormDefinition<typeof quizSchema> = {
  id: 'quiz',
  schema: quizSchema,
  emailOf: (d) => d.email,
  toLead: (d) => {
    const r = score(d)
    return {
      source: 'quiz',
      name: d.name,
      email: d.email,
      company: d.company || null,
      companySize: d.companySize || null,
      quizScore: r.total,
      quizBand: r.band,
      quizVersion: QUIZ_VERSION,
      quizAnswers: { answers: d.answers, areas: r.areas, priorities: r.priorities },
    }
  },
  recipients: (payload) => assessmentRecipients(payload),
  notification: (d, meta, leadId) => {
    const r = score(d)
    return {
      subject: `IT health check: ${r.total}/100 (${en.bands[r.band].name}) – ${d.company || d.name}`,
      title: `IT health check result: ${r.total}/100, ${en.bands[r.band].name}`,
      rows: [
        ['Name', d.name],
        ['Company', d.company || null],
        ['Employees', d.companySize || null],
        ['Email', `${d.email}${meta.emailVerified ? ' (verified)' : ''}`],
        ['Score', `${r.total}/100 (${en.bands[r.band].name})`],
        ['Areas', areaLine(r.areas)],
        ['Top priorities', r.priorities.map((p) => en.areas[p].title).join(', ') || null],
        ['Quiz version', QUIZ_VERSION],
        ['Language', meta.locale === 'ar' ? 'Arabic' : 'English'],
        ['Country (from IP)', meta.ipCountry],
        ['Lead in the admin', absoluteUrl(`/admin/collections/leads/${leadId}`)],
      ],
      message: {
        label: 'Answers',
        text: QUESTIONS.map((q, i) => `Q${i + 1}. ${en.questions[q.id].text} → ${en.questions[q.id].options[d.answers[q.id]]}`).join('\n'),
      },
    }
  },
  // The report the browser shows comes from here, not from the browser's own sum.
  result: (d, leadId) => {
    const r = score(d)
    return { leadId, total: r.total, band: r.band, areas: r.areas, priorities: r.priorities }
  },
  autoReply: (_payload, d, meta) => {
    const r = score(d)
    const c = copies[meta.locale]
    const t = report[meta.locale]
    return {
      subject: t.subject(r.total),
      title: t.title,
      paragraphs: [
        t.hi(d.name),
        `${t.score(r.total, c.bands[r.band].name)} ${c.bands[r.band].summary}`,
        `${t.areas}\n${AREAS.map((a) => `• ${c.areas[a.id].title}: ${r.areas[a.id]}/100`).join('\n')}`,
        ...(r.priorities.length
          ? [
              `${t.top}\n${r.priorities
                .map((p, i) => `${i + 1}. ${c.areas[p].priority} (${c.areas[p].service})`)
                .join('\n')}`,
            ]
          : []),
        t.next,
      ],
    }
  },
}
