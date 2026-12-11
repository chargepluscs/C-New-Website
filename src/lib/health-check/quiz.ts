import { routes } from '@/lib/routes'

/**
 * IT health check (§12.2 Stage 11), DRAFT for Charge+ to review. The structure lives here
 * (areas, questions, weights, bands, the service each area points to); the wording lives in
 * ./en.ts and ./ar.ts. Change QUIZ_VERSION whenever questions, answers or weights change, so
 * saved leads say which version they answered.
 */
export const QUIZ_VERSION = '2026-12-draft-1'

export const AREA_IDS = ['backup', 'security', 'devices', 'network', 'support', 'continuity'] as const
export type AreaId = (typeof AREA_IDS)[number]

export const QUESTION_IDS = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10', 'q11', 'q12'] as const
export type QuestionId = (typeof QUESTION_IDS)[number]

/** Each answer scores its position: the first option 0 points, the fourth 3. */
export const MAX_POINTS = 3
export type Points = 0 | 1 | 2 | 3

export type Area = {
  id: AreaId
  questions: { id: QuestionId; weight: number }[]
  /** Where "fix this" sends the visitor: the Charge+ service (or page) for this area. */
  href: string
}

export const AREAS: readonly Area[] = [
  {
    id: 'backup',
    questions: [
      { id: 'q1', weight: 1 },
      { id: 'q2', weight: 1 },
    ],
    // Backup and disaster recovery sit under Cybersecurity & Data Protection.
    href: routes.service('cybersecurity'),
  },
  {
    id: 'security',
    questions: [
      { id: 'q3', weight: 1 },
      { id: 'q4', weight: 1 },
    ],
    href: routes.service('cybersecurity'),
  },
  {
    id: 'devices',
    questions: [
      { id: 'q5', weight: 1 },
      { id: 'q6', weight: 1 },
    ],
    href: routes.service('managed-it'),
  },
  {
    id: 'network',
    questions: [
      { id: 'q7', weight: 1 },
      { id: 'q8', weight: 1 },
    ],
    href: routes.service('network'),
  },
  {
    id: 'support',
    questions: [
      { id: 'q9', weight: 1 },
      { id: 'q10', weight: 1 },
    ],
    // A managed-support plan.
    href: routes.plans,
  },
  {
    id: 'continuity',
    questions: [
      { id: 'q11', weight: 1 },
      { id: 'q12', weight: 1 },
    ],
    href: routes.service('managed-it'),
  },
]

/** Questions in the order they are asked, with their area. */
export const QUESTIONS = AREAS.flatMap((a) => a.questions.map((q) => ({ ...q, area: a.id })))

export const BAND_IDS = ['strong', 'steady', 'at-risk', 'attention'] as const
export type BandId = (typeof BAND_IDS)[number]

/** Lowest total score of each band, best first. */
export const BANDS: readonly { id: BandId; min: number; tone: 'green' | 'amber' | 'red' }[] = [
  { id: 'strong', min: 80, tone: 'green' },
  { id: 'steady', min: 60, tone: 'amber' },
  { id: 'at-risk', min: 40, tone: 'amber' },
  { id: 'attention', min: 0, tone: 'red' },
]

/** Area bar colour: green from 80, amber from 50, red below. */
export const areaTone = (score: number): 'green' | 'amber' | 'red' =>
  score >= 80 ? 'green' : score >= 50 ? 'amber' : 'red'

/** The wording of the quiz in one language (./en.ts, ./ar.ts). */
export type QuizCopy = {
  areas: Record<AreaId, { title: string; priority: string; service: string }>
  questions: Record<QuestionId, { text: string; why: string; options: [string, string, string, string] }>
  bands: Record<BandId, { name: string; summary: string }>
}
