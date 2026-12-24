import { describe, expect, it } from 'vitest'

import { celebratedYear } from '@/lib/new-year'

describe('New Year popup: the year it celebrates', () => {
  it.each([
    ['2026-10-31T12:00', 2026],
    ['2026-11-01T12:00', 2027],
    ['2026-12-31T12:00', 2027],
    ['2027-01-15T12:00', 2027],
  ])('%s → %i', (date, year) => expect(celebratedYear(new Date(date))).toBe(year))
})
