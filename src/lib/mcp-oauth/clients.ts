import { createHmac, timingSafeEqual } from 'crypto'

/**
 * Client registration (RFC 7591) without a table. The client ID is the registration itself,
 * signed with PAYLOAD_SECRET, so strangers calling the open endpoint can't fill the database.
 *
 * Only Claude's own callback addresses and apps on the person's own computer (Claude Code) may
 * register. Without that rule anyone could register an app that sends sign-ins to their server.
 */

const HOSTED_CALLBACKS = [
  'https://claude.ai/api/mcp/auth_callback',
  'https://claude.com/api/mcp/auth_callback',
]
const LOOPBACK = ['localhost', '127.0.0.1', '[::1]']
const MAX_URIS = 5
const MAX_URI_LENGTH = 300

export type Client = { id: string; name: string; redirectUris: string[] }

function loopbackUrl(uri: string): URL | null {
  if (!URL.canParse(uri)) return null
  const u = new URL(uri)
  const ok =
    u.protocol === 'http:' && LOOPBACK.includes(u.hostname) && !u.username && !u.password && !uri.includes('#')
  return ok ? u : null
}

export const isAllowedRedirect = (uri: string) =>
  uri.length <= MAX_URI_LENGTH && (HOSTED_CALLBACKS.includes(uri) || loopbackUrl(uri) !== null)

/** Exact match, except the port of a loopback address, which changes every time (RFC 8252 §7.3). */
export function redirectMatches(client: Client, uri: string): boolean {
  if (!isAllowedRedirect(uri)) return false
  if (client.redirectUris.includes(uri)) return true
  const asked = loopbackUrl(uri)
  if (!asked) return false
  return client.redirectUris.some((r) => {
    const known = loopbackUrl(r)
    return (
      known !== null &&
      known.hostname === asked.hostname &&
      known.pathname === asked.pathname &&
      known.search === asked.search
    )
  })
}

/**
 * What to call the app on the sign-in page and in the admin. The name an app gives itself proves
 * nothing, so an app on the person's computer is labelled as such.
 */
export function appLabel(client: Client, redirectUri: string): string {
  if (HOSTED_CALLBACKS.includes(redirectUri)) return 'Claude'
  return `${client.name || 'Unnamed app'} (app on your computer)`
}

const sign = (body: string, secret: string) =>
  createHmac('sha256', secret).update(`mcp-oauth-client:${body}`).digest()

export function createClient(redirectUris: string[], name: string, secret: string): Client {
  const body = Buffer.from(JSON.stringify({ r: redirectUris, n: name })).toString('base64url')
  return { id: `${body}.${sign(body, secret).toString('base64url')}`, name, redirectUris }
}

export function readClient(id: string | null, secret: string): Client | null {
  const [body, mac, extra] = (id ?? '').split('.')
  if (!id || !body || !mac || extra !== undefined) return null
  const given = Buffer.from(mac, 'base64url')
  const expected = sign(body, secret)
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null
  try {
    const { r, n } = JSON.parse(Buffer.from(body, 'base64url').toString()) as { r: string[]; n: string }
    return { id, name: n, redirectUris: r }
  } catch {
    return null
  }
}

/** Validates a registration request. */
export function parseRegistration(
  body: unknown,
): { ok: true; redirectUris: string[]; name: string } | { ok: false; error: string; description: string } {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  const uris = b.redirect_uris
  if (
    !Array.isArray(uris) ||
    uris.length === 0 ||
    uris.length > MAX_URIS ||
    !uris.every((u): u is string => typeof u === 'string' && isAllowedRedirect(u))
  ) {
    return {
      ok: false,
      error: 'invalid_redirect_uri',
      description: "Only Claude's callback address or a loopback address can be registered.",
    }
  }
  const name = typeof b.client_name === 'string' ? b.client_name : ''
  // Letters, digits and plain punctuation only: no control or text-direction characters.
  return { ok: true, redirectUris: uris, name: name.replace(/[^\p{L}\p{N} ._+()-]/gu, '').trim().slice(0, 60) }
}
