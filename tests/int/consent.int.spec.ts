import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  CONSENT_COOKIE,
  getConsent,
  parseConsent,
  saveConsent,
  serializeConsent,
  subscribeConsent,
} from '@/lib/consent'

describe('cookie consent', () => {
  beforeEach(() => {
    document.cookie = `${CONSENT_COOKIE}=;path=/;max-age=0`
  })

  it('is unknown until the visitor chooses', () => {
    expect(getConsent()).toBeNull()
  })

  it('round-trips each purpose separately', () => {
    for (const c of [
      { analytics: true, marketing: false },
      { analytics: false, marketing: true },
    ])
      expect(parseConsent(serializeConsent(c))).toEqual(c)
  })

  it('asks again for damaged values and other versions', () => {
    for (const raw of ['', 'yes', '1.a1', '1.a2.m0', '0.a1.m1', '2.a1.m1']) expect(parseConsent(raw)).toBeNull()
  })

  it('saves the choice and tells listeners', () => {
    const listener = vi.fn()
    const stop = subscribeConsent(listener)
    saveConsent({ analytics: true, marketing: false })
    expect(getConsent()).toEqual({ analytics: true, marketing: false })
    expect(document.cookie).toContain(`${CONSENT_COOKIE}=1.a1.m0`)
    expect(listener).toHaveBeenCalledTimes(1)
    stop()
  })
})
