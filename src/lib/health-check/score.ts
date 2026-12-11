import {
  AREAS,
  type AreaId,
  BANDS,
  type BandId,
  MAX_POINTS,
  QUESTION_IDS,
  type QuestionId,
} from './quiz'

export type Answers = Partial<Record<QuestionId, number>>

export type QuizResult = {
  /** 0–100: the average of the area scores. */
  total: number
  band: BandId
  /** 0–100 per area. */
  areas: Record<AreaId, number>
  /** Up to 3 weakest areas (below 100), weakest first; ties keep the quiz order. */
  priorities: AreaId[]
  /** Every question answered with a valid option. */
  complete: boolean
}

/** A valid answer (0–3) or null. */
function points(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= MAX_POINTS
    ? value
    : null
}

/**
 * Scores a set of answers. Pure, and the only scoring there is: the browser shows it at once and
 * the server runs it again on the saved answers, so a score sent from the browser is never
 * trusted. A missing or invalid answer counts as 0 points.
 */
export function scoreQuiz(answers: Answers): QuizResult {
  const areas = {} as Record<AreaId, number>
  for (const area of AREAS) {
    let got = 0
    let max = 0
    for (const q of area.questions) {
      got += (points(answers[q.id]) ?? 0) * q.weight
      max += MAX_POINTS * q.weight
    }
    areas[area.id] = max ? Math.round((got / max) * 100) : 0
  }
  const total = Math.round(AREAS.reduce((sum, a) => sum + areas[a.id], 0) / AREAS.length)
  const band = (BANDS.find((b) => total >= b.min) ?? BANDS[BANDS.length - 1]!).id
  const priorities = AREAS.map((a, i) => ({ id: a.id, score: areas[a.id], i }))
    .filter((a) => a.score < 100)
    .sort((a, b) => a.score - b.score || a.i - b.i)
    .slice(0, 3)
    .map((a) => a.id)
  const complete = QUESTION_IDS.every((id) => points(answers[id]) !== null)
  return { total, band, areas, priorities, complete }
}
