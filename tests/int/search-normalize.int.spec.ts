import { describe, expect, it } from 'vitest'

import { matchesSearch, normalizeSearch } from '@/lib/search/normalize'

/** §8.1 F: Arabic-aware matching for the product (and other) search boxes. No database needed. */
describe('normalizeSearch', () => {
  it('treats alef forms, taa marbuta and alef maqsura as the same letter', () => {
    expect(normalizeSearch('أجهزة')).toBe(normalizeSearch('اجهزه'))
    expect(normalizeSearch('إدارة')).toBe('اداره')
    expect(normalizeSearch('آلة')).toBe('اله')
    expect(normalizeSearch('مستشفى')).toBe(normalizeSearch('مستشفي'))
  })

  it('drops short vowels and the tatweel', () => {
    expect(normalizeSearch('كَامِيرَا')).toBe('كاميرا')
    expect(normalizeSearch('شـبـكة')).toBe('شبكه')
  })

  it('turns Arabic-Indic and Persian digits into 0-9', () => {
    expect(normalizeSearch('٢٤ منفذ')).toBe('24 منفذ')
    expect(normalizeSearch('۱۶')).toBe('16')
  })

  it('lower-cases Latin, removes accents and collapses spaces', () => {
    expect(normalizeSearch('  Café   PoE  ')).toBe('cafe poe')
  })
})

describe('matchesSearch', () => {
  const text = normalizeSearch('محوّل شبكة مُدار 24 منفذ PoE Grandstream')

  it('matches every word in any order, whatever the spelling', () => {
    expect(matchesSearch(text, 'شبكه ٢٤')).toBe(true)
    expect(matchesSearch(text, 'poe grandstream')).toBe(true)
    expect(matchesSearch(text, '')).toBe(true)
  })

  it('needs all the words', () => {
    expect(matchesSearch(text, 'شبكه كاميرا')).toBe(false)
  })
})
