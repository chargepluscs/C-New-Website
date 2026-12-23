import { AuthenticationError, LockedAuth, type Payload } from 'payload'

import { hasRole } from '@/access'
import { getPayloadClient } from '@/lib/cms'
import { hitLimits } from '@/lib/forms/rate-limit'
import { appLabel, type Client, readClient, redirectMatches } from '@/lib/mcp-oauth/clients'
import { isOurResource, issuer } from '@/lib/mcp-oauth/config'
import { overIpLimit, readBody, uniqueParams } from '@/lib/mcp-oauth/http'
import { errorPage, signInPage } from '@/lib/mcp-oauth/page'
import { issueCode } from '@/lib/mcp-oauth/store'

/**
 * /api/mcp-oauth/authorize — the page Claude opens. GET shows it, POST signs in and allows.
 *
 * Signing in and allowing are one step, and the password is always asked for: an existing admin
 * session is never used. So no other website can trigger an approval in the background.
 *
 * No Turnstile here, same as the admin sign-in: limits per IP and per email, and Payload's own
 * account lock after 5 wrong passwords, cover guessing.
 */
export const dynamic = 'force-dynamic'

type Params = Record<string, string>
type Checked =
  | { ok: false; response: Response }
  | { ok: true; client: Client; redirectUri: string; params: Params }

const KEPT = [
  'response_type',
  'client_id',
  'redirect_uri',
  'code_challenge',
  'code_challenge_method',
  'state',
  'scope',
  'resource',
]

function sendBack(redirectUri: string, state: string | undefined, result: Params): Response {
  const url = new URL(redirectUri)
  for (const [k, v] of Object.entries(result)) url.searchParams.set(k, v)
  if (state !== undefined) url.searchParams.set('state', state)
  url.searchParams.set('iss', issuer())
  return new Response(null, {
    status: 303,
    headers: { Location: url.href, 'Cache-Control': 'no-store' },
  })
}

/** The same checks for GET and POST: what the form sends back is never trusted. */
function check(payload: Payload, p: Params | null): Checked {
  // Until the client and address are known to be good, never redirect: show the problem here.
  const client = readClient(p?.client_id ?? null, payload.secret)
  if (!p || !client) return { ok: false, response: errorPage('This sign-in link is not valid.') }
  const redirectUri = p.redirect_uri
  if (!redirectUri || !redirectMatches(client, redirectUri)) {
    return { ok: false, response: errorPage('This sign-in link points to an address we do not recognise.') }
  }
  const fail = (error: string, error_description: string): Checked => ({
    ok: false,
    response: sendBack(redirectUri, p.state, { error, error_description }),
  })
  if (p.response_type !== 'code') return fail('unsupported_response_type', 'Use response_type=code.')
  if (p.code_challenge_method !== 'S256' || !/^[A-Za-z0-9_-]{43}$/.test(p.code_challenge ?? '')) {
    return fail('invalid_request', 'PKCE with S256 is required.')
  }
  if (!isOurResource(p.resource ?? null)) return fail('invalid_target', 'Unknown resource.')
  const params = Object.fromEntries(KEPT.filter((k) => p[k] !== undefined).map((k) => [k, p[k]!]))
  return { ok: true, client, redirectUri, params }
}

export async function GET(req: Request) {
  const payload = await getPayloadClient()
  const c = check(payload, uniqueParams(new URL(req.url).searchParams))
  if (!c.ok) return c.response
  return signInPage({ app: appLabel(c.client, c.redirectUri), redirectUri: c.redirectUri, params: c.params })
}

export async function POST(req: Request) {
  const payload = await getPayloadClient()
  if (req.headers.get('sec-fetch-site') === 'cross-site') return errorPage('This sign-in link is not valid.', 403)
  const text = await readBody(req)
  const form = text === null ? null : uniqueParams(new URLSearchParams(text))
  const c = check(payload, form)
  if (!c.ok || !form) return c.ok ? errorPage('This sign-in link is not valid.') : c.response

  if (form.decision !== 'allow') {
    return sendBack(c.redirectUri, c.params.state, { error: 'access_denied' })
  }

  const app = appLabel(c.client, c.redirectUri)
  const email = (form.email ?? '').trim().toLowerCase()
  const again = (error: string, status: number) =>
    signInPage({ app, redirectUri: c.redirectUri, params: c.params, email, error, status })

  const overIp = await overIpLimit(payload, req, 'login', { max: 30, windowSeconds: 900 })
  const perEmail = await hitLimits(payload, [
    { key: `mcp-oauth:login:email:${email}`, max: 10, windowSeconds: 900 },
  ])
  if (overIp || !perEmail.ok) return again('Too many tries. Wait 15 minutes, then try again.', 429)
  if (!email || !form.password) return again('Enter your email and password.', 400)

  let user
  try {
    ;({ user } = await payload.login({ collection: 'users', data: { email, password: form.password } }))
  } catch (error) {
    if (error instanceof LockedAuth) {
      return again('This account is locked after several wrong passwords. Wait 10 minutes, then try again.', 401)
    }
    if (error instanceof AuthenticationError) return again('The email or password is not right.', 401)
    payload.logger.error({ err: error, msg: 'mcp-oauth: sign-in failed' })
    return again('Something went wrong on our side. Try again in a minute.', 500)
  }
  if (!user || !hasRole({ ...user, collection: 'users' } as never, 'admin', 'editor')) {
    return again('This account is not allowed to edit the website. Ask an admin for the Editor role.', 403)
  }

  const code = await issueCode(payload, {
    clientId: c.client.id,
    userId: Number(user.id),
    app,
    redirectUri: c.redirectUri,
    codeChallenge: c.params.code_challenge!,
  })
  return sendBack(c.redirectUri, c.params.state, { code })
}
