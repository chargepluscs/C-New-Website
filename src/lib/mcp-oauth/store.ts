import { createHash, randomBytes } from 'crypto'

import { sql } from '@payloadcms/db-sqlite'
import type { Payload } from 'payload'

import { hasRole } from '@/access'
import type { McpConnection, McpOauthGrant, User } from '@/payload-types'

import { ACCESS_SECONDS, CODE_SECONDS, REFRESH_GRACE_SECONDS, REFRESH_SECONDS, SCOPE } from './config'

/** Codes, tokens and connections in the database. Tokens are random and stored only as hashes. */

const PREFIX = { code: 'cpmcp_c_', access: 'cpmcp_a_', refresh: 'cpmcp_r_' } as const
type Kind = keyof typeof PREFIX

/** Tells an access token from an API key (API keys are UUIDs). */
export const looksLikeAccessToken = (token: string) => token.startsWith(PREFIX.access)

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex')
const newSecret = (kind: Kind) => PREFIX[kind] + randomBytes(32).toString('base64url')
const inSeconds = (s: number) => new Date(Date.now() + s * 1000).toISOString()
const isPast = (iso: string) => Date.parse(iso) <= Date.now()

type Db = { drizzle: { run: (q: unknown) => Promise<{ rows: Record<string, unknown>[] }> } }
const run = (payload: Payload, query: unknown) => (payload.db as unknown as Db).drizzle.run(query)

export type TokenResponse = {
  access_token: string
  token_type: 'Bearer'
  expires_in: number
  refresh_token: string
  scope: string
}

async function findGrant(payload: Payload, kind: Kind, secret: string): Promise<McpOauthGrant | null> {
  if (!secret.startsWith(PREFIX[kind])) return null
  const { docs } = await payload.find({
    collection: 'mcp-oauth-grants',
    where: { hash: { equals: sha256(secret) }, kind: { equals: kind } },
    depth: 0,
    limit: 1,
    pagination: false,
  })
  return docs[0] ?? null
}

/** Marks a grant used. One atomic statement, so of two requests at once only one gets `true`. */
async function claim(payload: Payload, id: number): Promise<boolean> {
  const { rows } = await run(
    payload,
    sql`UPDATE "mcp_oauth_grants" SET "used_at" = ${new Date().toISOString()}
        WHERE "id" = ${id} AND "used_at" IS NULL RETURNING "id"`,
  )
  return rows.length === 1
}

/** The person as they are now, or null if they were removed or lost their role. */
async function findStaff(payload: Payload, user: McpConnection['user']): Promise<User | null> {
  const id = typeof user === 'object' ? user?.id : user
  if (!id) return null
  const doc = await payload.findByID({ collection: 'users', id, depth: 0, disableErrors: true })
  return doc && hasRole({ ...doc, collection: 'users' }, 'admin', 'editor') ? doc : null
}

async function findConnection(payload: Payload, ref: McpOauthGrant['connection']) {
  const id = typeof ref === 'object' ? ref?.id : ref
  if (!id) return null
  return payload.findByID({ collection: 'mcp-connections', id, depth: 0, disableErrors: true })
}

export async function revokeConnection(payload: Payload, id: number) {
  await payload.delete({ collection: 'mcp-connections', where: { id: { equals: id } } })
}

export async function issueCode(
  payload: Payload,
  data: { clientId: string; userId: number; app: string; redirectUri: string; codeChallenge: string },
): Promise<string> {
  await sweep(payload)
  const code = newSecret('code')
  await payload.create({
    collection: 'mcp-oauth-grants',
    data: {
      hash: sha256(code),
      kind: 'code',
      clientId: data.clientId,
      user: data.userId,
      app: data.app,
      redirectUri: data.redirectUri,
      codeChallenge: data.codeChallenge,
      expiresAt: inSeconds(CODE_SECONDS),
    },
  })
  return code
}

async function issueTokens(payload: Payload, clientId: string, connection: number): Promise<TokenResponse> {
  const access = newSecret('access')
  const refresh = newSecret('refresh')
  const save = (kind: 'access' | 'refresh', secret: string, seconds: number) =>
    payload.create({
      collection: 'mcp-oauth-grants',
      data: { hash: sha256(secret), kind, clientId, connection, expiresAt: inSeconds(seconds) },
    })
  await save('access', access, ACCESS_SECONDS)
  await save('refresh', refresh, REFRESH_SECONDS)
  return {
    access_token: access,
    token_type: 'Bearer',
    expires_in: ACCESS_SECONDS,
    refresh_token: refresh,
    scope: SCOPE,
  }
}

/** Swaps a code for tokens. Null = refuse with invalid_grant. */
export async function redeemCode(
  payload: Payload,
  args: { code: string; clientId: string; redirectUri: string; verifier: string },
): Promise<TokenResponse | null> {
  const grant = await findGrant(payload, 'code', args.code)
  if (!grant || grant.clientId !== args.clientId || grant.redirectUri !== args.redirectUri) return null
  // A code used twice may have been stolen: end the connection it made (RFC 6749 §4.1.2).
  if (grant.usedAt) {
    const made = await findConnection(payload, grant.connection)
    if (made) await revokeConnection(payload, made.id)
    return null
  }
  if (isPast(grant.expiresAt)) return null
  if (!/^[A-Za-z0-9._~-]{43,128}$/.test(args.verifier)) return null
  if (createHash('sha256').update(args.verifier).digest('base64url') !== grant.codeChallenge) return null

  const user = await findStaff(payload, grant.user)
  if (!user || !(await claim(payload, grant.id))) return null

  const connection = await payload.create({
    collection: 'mcp-connections',
    data: {
      app: grant.app || 'Claude',
      user: user.id,
      lastUsedAt: new Date().toISOString(),
      expiresAt: inSeconds(REFRESH_SECONDS),
    },
  })
  await payload.update({
    collection: 'mcp-oauth-grants',
    id: grant.id,
    data: { connection: connection.id },
  })
  return issueTokens(payload, args.clientId, connection.id)
}

/** Swaps a refresh token for new tokens. Null = refuse with invalid_grant. */
export async function refreshTokens(
  payload: Payload,
  args: { refreshToken: string; clientId: string },
): Promise<TokenResponse | null> {
  const grant = await findGrant(payload, 'refresh', args.refreshToken)
  if (!grant || grant.clientId !== args.clientId || isPast(grant.expiresAt)) return null
  const connection = await findConnection(payload, grant.connection)
  if (!connection || !(await findStaff(payload, connection.user))) return null

  // An old refresh token coming back later may have been stolen: end the connection.
  if (grant.usedAt && Date.parse(grant.usedAt) < Date.now() - REFRESH_GRACE_SECONDS * 1000) {
    await revokeConnection(payload, connection.id)
    return null
  }
  if (!grant.usedAt) await claim(payload, grant.id)

  await run(
    payload,
    sql`UPDATE "mcp_connections" SET "expires_at" = ${inSeconds(REFRESH_SECONDS)} WHERE "id" = ${connection.id}`,
  )
  return issueTokens(payload, args.clientId, connection.id)
}

/** The person behind an access token, read fresh each time so removals and role changes count. */
export async function userForAccessToken(payload: Payload, token: string): Promise<User | null> {
  const grant = await findGrant(payload, 'access', token)
  if (!grant || isPast(grant.expiresAt)) return null
  const connection = await findConnection(payload, grant.connection)
  if (!connection) return null
  const user = await findStaff(payload, connection.user)
  if (!user) return null
  if (!connection.lastUsedAt || Date.parse(connection.lastUsedAt) < Date.now() - 5 * 60_000) {
    await run(
      payload,
      sql`UPDATE "mcp_connections" SET "last_used_at" = ${new Date().toISOString()} WHERE "id" = ${connection.id}`,
    )
  }
  return user
}

/** Drops expired rows. Runs when someone signs in, which is often enough for a small team. */
async function sweep(payload: Payload) {
  const now = new Date().toISOString()
  const yesterday = new Date(Date.now() - 86400_000).toISOString()
  await run(payload, sql`DELETE FROM "mcp_oauth_grants" WHERE "expires_at" < ${yesterday}`)
  await run(payload, sql`DELETE FROM "mcp_connections" WHERE "expires_at" < ${now}`)
}
