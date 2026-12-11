import { describe, expect, it } from 'vitest'

import { ar } from '@/lib/health-check/ar'
import { en } from '@/lib/health-check/en'
import { AREA_IDS, BAND_IDS, QUESTION_IDS, QUESTIONS } from '@/lib/health-check/quiz'
import { type Answers, scoreQuiz } from '@/lib/health-check/score'

/** Stage 11: the IT health check's pure scoring (also run on the server). */
const all = (p: number): Answers => Object.fromEntries(QUESTION_IDS.map((id) => [id, p]))

describe('IT health check scoring', () => {
  it('all best answers: 100, Strong, no priorities', () => {
    const r = scoreQuiz(all(3))
    expect(r).toMatchObject({ total: 100, band: 'strong', priorities: [], complete: true })
    expect(Object.values(r.areas)).toEqual(AREA_IDS.map(() => 100))
  })

  it('all worst answers: 0, Needs attention now, the first 3 areas as priorities', () => {
    const r = scoreQuiz(all(0))
    expect(r).toMatchObject({ total: 0, band: 'attention', complete: true })
    expect(r.priorities).toEqual(['backup', 'security', 'devices'])
  })

  it('mixed answers: area scores, average total, weakest areas first', () => {
    const answers: Answers = {
      ...all(3),
      q1: 0, q2: 1, // backup 1/6 → 17
      q3: 2, q4: 2, // security 4/6 → 67
      q9: 1, q10: 2, // support 3/6 → 50
    }
    const r = scoreQuiz(answers)
    expect(r.areas).toEqual({ backup: 17, security: 67, devices: 100, network: 100, support: 50, continuity: 100 })
    expect(r.total).toBe(72) // (17+67+100+100+50+100)/6 = 72.3
    expect(r.band).toBe('steady')
    expect(r.priorities).toEqual(['backup', 'support', 'security'])
  })

  it('band edges', () => {
    // 2 points everywhere → 67 → steady; check the band thresholds on totals directly too.
    expect(scoreQuiz(all(2)).band).toBe('steady')
    expect(scoreQuiz(all(1))).toMatchObject({ total: 33, band: 'attention' })
    const atRisk = { ...all(1), q1: 3, q2: 3, q3: 3 } // backup 100, security 67, rest 33 → 50
    expect(scoreQuiz(atRisk)).toMatchObject({ total: 50, band: 'at-risk' })
    const strong = { ...all(3), q1: 1 } // backup 67 → (67+500)/6 = 94.5
    expect(scoreQuiz(strong)).toMatchObject({ total: 95, band: 'strong' })
  })

  it('a missing or invalid answer counts as 0 and marks the result incomplete', () => {
    const missing = { ...all(3) }
    delete missing.q12
    const r = scoreQuiz(missing)
    expect(r.complete).toBe(false)
    expect(r.areas.continuity).toBe(50)
    expect(r.priorities).toEqual(['continuity'])
    for (const bad of [4, -1, 1.5, '3', null]) {
      const res = scoreQuiz({ ...all(3), q1: bad as number })
      expect(res.complete).toBe(false)
      expect(res.areas.backup).toBe(50)
    }
  })

  it('EN and AR copy cover every question, area and band with 4 answers each', () => {
    expect(QUESTIONS).toHaveLength(12)
    for (const copy of [en, ar]) {
      for (const id of QUESTION_IDS) {
        expect(copy.questions[id].text).toBeTruthy()
        expect(copy.questions[id].why).toBeTruthy()
        expect(copy.questions[id].options).toHaveLength(4)
      }
      for (const id of AREA_IDS) expect(copy.areas[id].priority).toBeTruthy()
      for (const id of BAND_IDS) expect(copy.bands[id].summary).toBeTruthy()
    }
  })
})
