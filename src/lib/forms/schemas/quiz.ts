import { z } from 'zod'

import { MAX_POINTS, QUESTION_IDS } from '@/lib/health-check/quiz'

import { f } from '../fields'
import { COMPANY_SIZES } from './assessment'

/**
 * IT health check report (§12.2 Stage 11): the 12 answers plus who to send the report to.
 * Only the answers are trusted from the browser: the server scores them again.
 */
const answer = z.number({ error: 'choice' }).int().min(0).max(MAX_POINTS)

export const quizSchema = z.object({
  answers: z
    .object(Object.fromEntries(QUESTION_IDS.map((id) => [id, answer])) as Record<(typeof QUESTION_IDS)[number], typeof answer>)
    .strict(),
  name: f.name(),
  email: f.email(),
  company: f.optionalText(150),
  companySize: f.optionalChoice(COMPANY_SIZES),
})

export type QuizInput = z.input<typeof quizSchema>
export type QuizData = z.output<typeof quizSchema>
