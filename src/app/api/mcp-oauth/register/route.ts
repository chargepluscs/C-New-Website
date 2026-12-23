import { getPayloadClient } from '@/lib/cms'
import { createClient, parseRegistration } from '@/lib/mcp-oauth/clients'
import { noStore, oauthError, overIpLimit, readBody } from '@/lib/mcp-oauth/http'

/** POST /api/mcp-oauth/register — Claude introduces itself before the first sign-in (RFC 7591). */
export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  const payload = await getPayloadClient()
  // Generous: all Claude users share a few Anthropic addresses.
  const wait = await overIpLimit(payload, req, 'register', { max: 60, windowSeconds: 600 })
  if (wait) return oauthError('temporarily_unavailable', 'Too many requests.', 429, { 'Retry-After': String(wait) })

  let body: unknown = null
  try {
    body = JSON.parse((await readBody(req)) ?? '')
  } catch {
    return oauthError('invalid_client_metadata', 'The body must be JSON.')
  }
  const parsed = parseRegistration(body)
  if (!parsed.ok) return oauthError(parsed.error, parsed.description)

  const client = createClient(parsed.redirectUris, parsed.name, payload.secret)
  return Response.json(
    {
      client_id: client.id,
      client_id_issued_at: Math.floor(Date.now() / 1000),
      client_name: client.name,
      redirect_uris: client.redirectUris,
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
    },
    { status: 201, headers: noStore },
  )
}
