import { describe, expect, it, vi } from 'vitest'

import { clientIp, visitorCountry } from '@/lib/request-info'
import { baseSecurityHeaders, contentSecurityPolicy } from '@/lib/security-headers'
import { verifyTurnstile } from '@/lib/turnstile'

const h = (o: Record<string, string>) => new Headers(o)

describe('request info behind Cloudflare', () => {
  it('uses CF-Connecting-IP only when Cloudflare is trusted', () => {
    const headers = h({ 'cf-connecting-ip': '41.1.1.1', 'x-forwarded-for': '9.9.9.9, 10.0.0.1' })
    expect(clientIp(headers, true)).toBe('41.1.1.1')
    expect(clientIp(headers, false)).toBe('9.9.9.9')
    expect(clientIp(h({}), true)).toBeNull()
  })

  it('reads the country and ignores unknown and Tor', () => {
    expect(visitorCountry(h({ 'cf-ipcountry': 'eg' }), true)).toBe('EG')
    expect(visitorCountry(h({ 'cf-ipcountry': 'XX' }), true)).toBeNull()
    expect(visitorCountry(h({ 'cf-ipcountry': 'T1' }), true)).toBeNull()
    expect(visitorCountry(h({ 'cf-ipcountry': 'SA' }), false)).toBeNull()
  })
})

describe('Turnstile verification', () => {
  it('passes without keys in development and fails without keys in production', async () => {
    expect((await verifyTurnstile('x', null, { secret: '', production: false })).ok).toBe(true)
    expect(await verifyTurnstile('x', null, { secret: '', production: true })).toEqual({
      ok: false,
      reason: 'not-configured',
    })
  })

  it('rejects a missing token without calling Cloudflare', async () => {
    const fetchImpl = vi.fn()
    const r = await verifyTurnstile('', null, { secret: 's', fetchImpl })
    expect(r.ok).toBe(false)
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('sends secret, token and IP and reads the answer', async () => {
    const fetchImpl = vi.fn(async (_url: unknown, init?: RequestInit) => {
      const body = init?.body as URLSearchParams
      expect(body.get('secret')).toBe('s')
      expect(body.get('response')).toBe('tok')
      expect(body.get('remoteip')).toBe('41.1.1.1')
      return Response.json({ success: false, 'error-codes': ['timeout-or-duplicate'] })
    })
    const r = await verifyTurnstile('tok', '41.1.1.1', { secret: 's', fetchImpl: fetchImpl as never })
    expect(r).toEqual({ ok: false, reason: 'timeout-or-duplicate' })
  })

  it('fails closed when Cloudflare is unreachable', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error('down')
    })
    expect((await verifyTurnstile('tok', null, { secret: 's', fetchImpl })).reason).toBe('unreachable')
  })
})

describe('security headers', () => {
  it('production CSP has no eval and upgrades to HTTPS', () => {
    const csp = contentSecurityPolicy(false, true)
    expect(csp).not.toContain('unsafe-eval')
    expect(csp).toContain('https://challenges.cloudflare.com')
    expect(csp).toContain("frame-ancestors 'self'")
    expect(csp).toContain('upgrade-insecure-requests')
  })

  it('sends HSTS only over HTTPS', () => {
    expect(baseSecurityHeaders(true).some((x) => x.key === 'Strict-Transport-Security')).toBe(true)
    expect(baseSecurityHeaders(false).some((x) => x.key === 'Strict-Transport-Security')).toBe(false)
  })
})
