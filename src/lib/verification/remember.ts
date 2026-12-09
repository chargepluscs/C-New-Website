import { createHmac, timingSafeEqual } from 'crypto'

/**
 * "This browser already confirmed this email" (§8.1 H): a signed, HTTP-only cookie valid for
 * 30 days, so a returning visitor isn't asked for a code again for the same address.
 */
export const REMEMBER_COOKIE = 'cp_email_ok'
export const REMEMBER_DAYS = 30

const sign = (value: string) =>
  createHmac('sha256', process.env.PAYLOAD_SECRET || '')
    .update(`remember-email:${value}`)
    .digest('base64url')

export function rememberValue(email: string, now = Date.now()): string {
  const body = Buffer.from(
    JSON.stringify({ e: email.trim().toLowerCase(), x: now + REMEMBER_DAYS * 86_400_000 }),
  ).toString('base64url')
  return `${body}.${sign(body)}`
}

/** True if the cookie is genuine, unexpired and for this email. */
export function isRemembered(cookie: string | undefined, email: string, now = Date.now()): boolean {
  if (!cookie || cookie.length > 1024 || !process.env.PAYLOAD_SECRET) return false
  const [body, sig] = cookie.split('.')
  if (!body || !sig) return false
  const a = Buffer.from(sig)
  const b = Buffer.from(sign(body))
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false
  try {
    const v = JSON.parse(Buffer.from(body, 'base64url').toString()) as { e?: string; x?: number }
    return v.e === email.trim().toLowerCase() && typeof v.x === 'number' && v.x > now
  } catch {
    return false
  }
}

export const rememberCookieOptions = () => ({
  httpOnly: true,
  secure: (process.env.NEXT_PUBLIC_SERVER_URL || '').startsWith('https://'),
  sameSite: 'lax' as const,
  path: '/',
  maxAge: REMEMBER_DAYS * 86_400,
})
