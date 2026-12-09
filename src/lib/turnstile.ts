/**
 * Cloudflare Turnstile server-side check, for every public form and the AI assistant.
 * Keys: NEXT_PUBLIC_TURNSTILE_SITE_KEY (build time) and TURNSTILE_SECRET_KEY (cPanel env).
 *
 * With no secret set, checks pass in development and fail in production, so a production
 * deploy without keys can't silently accept bots.
 */

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

/** Name of the hidden field the widget fills in. */
export const TURNSTILE_FIELD = 'cf-turnstile-response'

export type TurnstileResult = { ok: boolean; reason?: string }

export async function verifyTurnstile(
  token: string | null | undefined,
  remoteIp?: string | null,
  opts: { secret?: string; production?: boolean; fetchImpl?: typeof fetch } = {},
): Promise<TurnstileResult> {
  const secret = opts.secret ?? process.env.TURNSTILE_SECRET_KEY
  const production = opts.production ?? process.env.NODE_ENV === 'production'
  const doFetch = opts.fetchImpl ?? fetch

  if (!secret) return production ? { ok: false, reason: 'not-configured' } : { ok: true }
  if (!token || token.length > 2048) return { ok: false, reason: 'missing-token' }

  const body = new URLSearchParams({ secret, response: token })
  if (remoteIp) body.set('remoteip', remoteIp)

  try {
    const res = await doFetch(VERIFY_URL, {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(5000),
    })
    const data = (await res.json()) as { success?: boolean; 'error-codes'?: string[] }
    return data.success ? { ok: true } : { ok: false, reason: data['error-codes']?.[0] ?? 'failed' }
  } catch {
    return { ok: false, reason: 'unreachable' }
  }
}
