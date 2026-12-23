import { getPayloadClient } from '@/lib/cms'
import { readClient } from '@/lib/mcp-oauth/clients'
import { isOurResource } from '@/lib/mcp-oauth/config'
import { noStore, oauthError, overIpLimit, readBody, uniqueParams } from '@/lib/mcp-oauth/http'
import { redeemCode, refreshTokens } from '@/lib/mcp-oauth/store'

/** POST /api/mcp-oauth/token — swaps a sign-in code or a refresh token for new tokens. */
export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  const payload = await getPayloadClient()
  const wait = await overIpLimit(payload, req, 'token', { max: 120, windowSeconds: 60 })
  if (wait) return oauthError('temporarily_unavailable', 'Too many requests.', 429, { 'Retry-After': String(wait) })

  const type = req.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase()
  const text = type === 'application/x-www-form-urlencoded' ? await readBody(req) : null
  const p = text === null ? null : uniqueParams(new URLSearchParams(text))
  if (!p) return oauthError('invalid_request', 'Send each parameter once, form-encoded.')

  const client = readClient(p.client_id ?? null, payload.secret)
  if (!client) return oauthError('invalid_client', 'Unknown client.', 401)
  if (!isOurResource(p.resource ?? null)) return oauthError('invalid_target', 'Unknown resource.')

  let tokens
  if (p.grant_type === 'authorization_code') {
    if (!p.code || !p.redirect_uri || !p.code_verifier) {
      return oauthError('invalid_request', 'code, redirect_uri and code_verifier are required.')
    }
    tokens = await redeemCode(payload, {
      code: p.code,
      clientId: client.id,
      redirectUri: p.redirect_uri,
      verifier: p.code_verifier,
    })
  } else if (p.grant_type === 'refresh_token') {
    if (!p.refresh_token) return oauthError('invalid_request', 'refresh_token is required.')
    tokens = await refreshTokens(payload, { refreshToken: p.refresh_token, clientId: client.id })
  } else {
    return oauthError('unsupported_grant_type', 'Use authorization_code or refresh_token.')
  }

  if (!tokens) return oauthError('invalid_grant', 'Expired, already used or revoked. Sign in again.')
  return Response.json(tokens, { headers: noStore })
}
