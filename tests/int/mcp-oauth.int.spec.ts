// @vitest-environment node
import { createHash, randomBytes, randomUUID } from 'crypto'

import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { GET as protectedResource } from '@/app/.well-known/oauth-protected-resource/[[...path]]/route'
import { GET as serverInfo } from '@/app/.well-known/oauth-authorization-server/route'
import { POST as mcpPost } from '@/app/api/mcp/route'
import { GET as authorizeGet, POST as authorizePost } from '@/app/api/mcp-oauth/authorize/route'
import { POST as registerPost } from '@/app/api/mcp-oauth/register/route'
import { POST as tokenPost } from '@/app/api/mcp-oauth/token/route'
import { createClient, readClient, redirectMatches } from '@/lib/mcp-oauth/clients'
import { issuer, mcpUrl } from '@/lib/mcp-oauth/config'
import config from '@/payload.config'

const { revalidatePath } = vi.hoisted(() => ({ revalidatePath: vi.fn() }))
vi.mock('next/cache', async (original) => ({ ...(await original<object>()), revalidatePath }))

/** Signing in to the MCP endpoint from Claude: the whole flow and the ways it must refuse. */

const CALLBACK = 'https://claude.ai/api/mcp/auth_callback'
const PASSWORD = 'correct-horse-battery-1'
const emails = {
  admin: 'oauth-admin@test.local',
  editor: 'oauth-editor@test.local',
  other: 'oauth-other@test.local',
  leaver: 'oauth-leaver@test.local',
}
type Role = keyof typeof emails

let payload: Payload
const ids = {} as Record<Role, number>
// A fresh address per test, so the per-IP limits of one test don't reach the next.
let ip = ''

const url = (path: string) => `${issuer()}${path}`
const sha = (v: string, enc: 'hex' | 'base64url' = 'hex') => createHash('sha256').update(v).digest(enc)

async function removeUsers() {
  await payload.delete({ collection: 'users', where: { email: { in: Object.values(emails) } } })
}
async function addUser(role: Role) {
  const doc = await payload.create({
    collection: 'users',
    data: { email: emails[role], password: PASSWORD, roles: [role === 'admin' ? 'admin' : 'editor'] },
  })
  ids[role] = doc.id
}

const register = (body: unknown) =>
  registerPost(
    new Request(url('/api/mcp-oauth/register'), {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
      body: JSON.stringify(body),
    }),
  )

async function newClient(redirectUris = [CALLBACK]) {
  const res = await register({ client_name: 'Claude', redirect_uris: redirectUris })
  expect(res.status).toBe(201)
  return ((await res.json()) as { client_id: string }).client_id
}

function request(clientId: string, over: Record<string, string | undefined> = {}) {
  const verifier = randomBytes(32).toString('base64url')
  const params = {
    response_type: 'code',
    client_id: clientId,
    redirect_uri: CALLBACK,
    code_challenge: sha(verifier, 'base64url'),
    code_challenge_method: 'S256',
    state: 'state-123',
    resource: mcpUrl(),
    ...over,
  }
  const defined = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined))
  return { verifier, params: defined as Record<string, string> }
}

const open = (params: Record<string, string>) =>
  authorizeGet(new Request(`${url('/api/mcp-oauth/authorize')}?${new URLSearchParams(params)}`))

const submit = (params: Record<string, string>, headers: Record<string, string> = {}) =>
  authorizePost(
    new Request(url('/api/mcp-oauth/authorize'), {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-forwarded-for': ip, ...headers },
      body: new URLSearchParams({ decision: 'allow', ...params }),
    }),
  )

const token = (params: Record<string, string>) =>
  tokenPost(
    new Request(url('/api/mcp-oauth/token'), {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-forwarded-for': ip },
      body: new URLSearchParams(params),
    }),
  )

const mcp = (method: string, auth?: string, params: unknown = {}) =>
  mcpPost(
    new Request(mcpUrl(), {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        ...(auth && { authorization: `Bearer ${auth}` }),
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    }),
  )

const back = (res: Response) => new URL(res.headers.get('location')!).searchParams

async function getCode(who: Role, clientId?: string) {
  const client = clientId ?? (await newClient())
  const { params, verifier } = request(client)
  const res = await submit({ ...params, email: emails[who], password: PASSWORD })
  expect(res.status).toBe(303)
  return { client, verifier, code: back(res).get('code')! }
}
const swap = (c: { client: string; verifier: string; code: string }, over: Record<string, string> = {}) =>
  token({
    grant_type: 'authorization_code',
    client_id: c.client,
    code: c.code,
    redirect_uri: CALLBACK,
    code_verifier: c.verifier,
    ...over,
  })

type Tokens = { access_token: string; refresh_token: string; expires_in: number }
async function connect(who: Role) {
  const c = await getCode(who)
  const res = await swap(c)
  expect(res.status).toBe(200)
  return { ...((await res.json()) as Tokens), client: c.client, code: c }
}
const refresh = (t: { client: string; refresh_token: string }, over = {}) =>
  token({ grant_type: 'refresh_token', client_id: t.client, refresh_token: t.refresh_token, ...over })

const works = async (access: string) => (await mcp('tools/list', access)).status
const errorOf = async (res: Response) => ((await res.json()) as { error: string }).error
const connectionsOf = (who: Role) =>
  payload.find({ collection: 'mcp-connections', where: { user: { equals: ids[who] } }, depth: 0 })

/** Rewrites a stored date, to test expiry without waiting. */
const setDate = (secret: string, field: 'expiresAt' | 'usedAt', secondsFromNow: number) =>
  payload.update({
    collection: 'mcp-oauth-grants',
    where: { hash: { equals: sha(secret) } },
    data: { [field]: new Date(Date.now() + secondsFromNow * 1000).toISOString() },
  })

beforeAll(async () => {
  payload = await getPayload({ config: await config })
  await removeUsers()
  for (const role of Object.keys(emails) as Role[]) await addUser(role)
})
afterAll(removeUsers)
beforeEach(async () => {
  ip = `test-${randomUUID()}`
  // Per-email limits would otherwise add up over the whole file.
  await payload.delete({ collection: 'rate-limits', where: { id: { exists: true } } })
})

describe('Discovery', () => {
  it('a call without a token points Claude to the sign-in', async () => {
    const res = await mcp('tools/list')
    expect(res.status).toBe(401)
    expect(res.headers.get('www-authenticate')).toBe(
      `Bearer resource_metadata="${issuer()}/.well-known/oauth-protected-resource/api/mcp", scope="content"`,
    )
  })

  it('publishes matching metadata', async () => {
    const at = (path?: string[]) => protectedResource(new Request(url('/')), { params: Promise.resolve({ path }) })
    const resource = await (await at(['api', 'mcp'])).json()
    expect(resource).toMatchObject({ resource: mcpUrl(), authorization_servers: [issuer()] })
    expect((await at()).status).toBe(200)
    expect((await at(['api', 'users'])).status).toBe(404)
    expect(await serverInfo().json()).toMatchObject({
      issuer: issuer(),
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none'],
    })
  })
})

describe('Registration', () => {
  it("accepts only Claude's callback and addresses on the person's own computer", async () => {
    for (const uri of [CALLBACK, 'http://localhost:3118/callback', 'http://127.0.0.1/callback']) {
      expect((await register({ redirect_uris: [uri] })).status, uri).toBe(201)
    }
    for (const uri of [
      'https://evil.example/callback',
      'https://claude.ai.evil.example/api/mcp/auth_callback',
      'https://claude.ai/api/mcp/auth_callback/../x',
      'http://localhost@evil.example/callback',
      'http://localhost.evil.example/callback',
      'https://localhost/callback',
      'javascript:alert(1)',
      '',
    ]) {
      const res = await register({ redirect_uris: [uri] })
      expect(res.status, uri).toBe(400)
      expect(await errorOf(res)).toBe('invalid_redirect_uri')
    }
    expect((await register({ redirect_uris: [CALLBACK, 'https://evil.example/x'] })).status).toBe(400)
    expect((await register({})).status).toBe(400)
  })

  it('refuses client IDs it did not sign', () => {
    const real = createClient([CALLBACK], 'Claude', 'secret-a')
    expect(readClient(real.id, 'secret-a')?.redirectUris).toEqual([CALLBACK])
    expect(readClient(real.id, 'secret-b')).toBeNull()
    const body = Buffer.from(JSON.stringify({ r: ['https://evil.example/x'], n: '' })).toString('base64url')
    expect(readClient(`${body}.${real.id.split('.')[1]}`, 'secret-a')).toBeNull()
    expect(readClient('x', 'secret-a')).toBeNull()
    expect(readClient(null, 'secret-a')).toBeNull()
  })

  it('ignores the port of a loopback address but nothing else', () => {
    const c = createClient(['http://localhost:3118/callback'], '', 's')
    expect(redirectMatches(c, 'http://localhost:9999/callback')).toBe(true)
    expect(redirectMatches(c, 'http://localhost:9999/other')).toBe(false)
    expect(redirectMatches(c, 'http://127.0.0.1:3118/callback')).toBe(false)
    expect(redirectMatches(c, CALLBACK)).toBe(false)
  })

  it('is rate limited', async () => {
    let last = 201
    for (let i = 0; i < 61; i++) last = (await register({ redirect_uris: [CALLBACK] })).status
    expect(last).toBe(429)
  })
})

describe('Sign-in page', () => {
  it('shows the app, where it goes and a password field, and cannot be framed', async () => {
    const { params } = request(await newClient(), { state: '"><script>x</script>' })
    const res = await open(params)
    const html = await res.text()
    expect(res.status).toBe(200)
    expect(html).toContain('Connect Claude to the website')
    expect(html).toContain('<strong>claude.ai</strong>')
    expect(html).toContain('type="password"')
    expect(html).not.toContain('<script>')
    const csp = res.headers.get('content-security-policy')!
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).toContain("form-action 'self' https://claude.ai")
  })

  it('never redirects when the client or address is wrong', async () => {
    const client = await newClient()
    for (const over of [
      { client_id: 'made-up' },
      { redirect_uri: 'https://evil.example/x' },
      { redirect_uri: 'http://localhost:1/callback' },
      { redirect_uri: undefined },
    ]) {
      const { params } = request(client, over)
      for (const res of [await open(params), await submit({ ...params, email: emails.editor, password: PASSWORD })]) {
        expect(res.status).toBe(400)
        expect(res.headers.get('location')).toBeNull()
      }
    }
  })

  it('sends other mistakes back to the app', async () => {
    const client = await newClient()
    const cases: [Record<string, string | undefined>, string][] = [
      [{ response_type: 'token' }, 'unsupported_response_type'],
      [{ code_challenge: undefined }, 'invalid_request'],
      [{ code_challenge_method: 'plain' }, 'invalid_request'],
      [{ resource: 'https://other.example/mcp' }, 'invalid_target'],
    ]
    for (const [over, error] of cases) {
      const q = back(await open(request(client, over).params))
      expect(q.get('error')).toBe(error)
      expect(q.get('state')).toBe('state-123')
      expect(q.get('iss')).toBe(issuer())
    }
  })

  it('cancel gives no access', async () => {
    const { params } = request(await newClient())
    const q = back(await submit({ ...params, decision: 'deny', email: emails.editor, password: PASSWORD }))
    expect(q.get('error')).toBe('access_denied')
    expect(q.get('code')).toBeNull()
  })

  it('refuses wrong passwords, unknown people and forms sent from other sites', async () => {
    const { params } = request(await newClient())
    const wrong = await submit({ ...params, email: emails.editor, password: 'nope' })
    expect(wrong.status).toBe(401)
    const unknown = await submit({ ...params, email: 'nobody@test.local', password: 'nope' })
    expect(unknown.status).toBe(401)
    for (const res of [wrong, unknown]) expect(await res.text()).toContain('The email or password is not right.')
    const cross = await submit(
      { ...params, email: emails.editor, password: PASSWORD },
      { 'sec-fetch-site': 'cross-site' },
    )
    expect(cross.status).toBe(403)
  })

  it('limits tries per email even from different addresses', async () => {
    const { params } = request(await newClient())
    let last = 0
    for (let i = 0; i < 11; i++) {
      ip = `test-${randomUUID()}`
      last = (await submit({ ...params, email: 'guess@test.local', password: 'x' })).status
    }
    expect(last).toBe(429)
  })
})

describe('Tokens', () => {
  it('a full sign-in can list and read content as that person', async () => {
    const t = await connect('editor')
    expect(t.expires_in).toBe(3600)
    const list = await (await mcp('tools/list', t.access_token)).text()
    expect(list).toContain('findServices')
    expect(list).toContain('setRichText')
    expect(list).not.toMatch(/"(delete|createUsers|findLeads)/)
    const found = await (
      await mcp('tools/call', t.access_token, { name: 'findServices', arguments: { limit: 1 } })
    ).text()
    expect(found).toContain('slug')
  })

  it('stores hashes only', async () => {
    const t = await connect('editor')
    const { docs } = await payload.find({ collection: 'mcp-oauth-grants', pagination: false, depth: 0 })
    const all = JSON.stringify(docs)
    for (const secret of [t.access_token, t.refresh_token, t.code.code]) {
      expect(all).toContain(sha(secret))
      expect(all).not.toContain(secret)
    }
  })

  it('a code needs its own verifier, client and address, and expires', async () => {
    const c = await getCode('editor')
    const refused = [
      await swap(c, { code_verifier: randomBytes(32).toString('base64url') }),
      await swap(c, { client_id: await newClient([CALLBACK, 'http://localhost/callback']) }),
      await swap(c, { redirect_uri: 'https://claude.com/api/mcp/auth_callback' }),
      await swap(c, { code: 'cpmcp_c_made-up' }),
    ]
    for (const res of refused) {
      expect(res.status).toBe(400)
      expect(await errorOf(res)).toBe('invalid_grant')
    }
    await setDate(c.code, 'expiresAt', -1)
    expect(await errorOf(await swap(c))).toBe('invalid_grant')
  })

  it('a code works once; using it again ends the connection', async () => {
    const t = await connect('editor')
    expect(await works(t.access_token)).toBe(200)
    expect(await errorOf(await swap(t.code))).toBe('invalid_grant')
    expect(await works(t.access_token)).toBe(401)
  })

  it('two swaps of one code at the same time give at most one connection', async () => {
    const before = (await connectionsOf('other')).totalDocs
    const c = await getCode('other')
    const ok = (await Promise.all([swap(c), swap(c), swap(c)])).filter((r) => r.status === 200)
    expect(ok.length).toBeLessThanOrEqual(1)
    expect((await connectionsOf('other')).totalDocs - before).toBeLessThanOrEqual(1)
  })

  it('an expired access token gets a 401 and refreshing fixes it', async () => {
    const t = await connect('editor')
    await setDate(t.access_token, 'expiresAt', -1)
    const res = await mcp('tools/list', t.access_token)
    expect(res.status).toBe(401)
    expect(res.headers.get('www-authenticate')).toContain('error="invalid_token"')
    const next = (await (await refresh(t)).json()) as Tokens
    expect(next.refresh_token).not.toBe(t.refresh_token)
    expect(await works(next.access_token)).toBe(200)
  })

  it('a repeated refresh is fine for a minute, then ends the connection', async () => {
    const t = await connect('editor')
    const next = (await (await refresh(t)).json()) as Tokens
    expect((await refresh(t)).status).toBe(200)
    await setDate(t.refresh_token, 'usedAt', -120)
    expect(await errorOf(await refresh(t))).toBe('invalid_grant')
    expect(await works(next.access_token)).toBe(401)
    expect(await errorOf(await refresh({ ...t, ...next }))).toBe('invalid_grant')
  })

  it('refuses expired refresh tokens, other clients and mixed-up tokens', async () => {
    const t = await connect('editor')
    const other = await newClient(['http://localhost/callback'])
    expect(await errorOf(await refresh(t, { client_id: other }))).toBe('invalid_grant')
    expect(await errorOf(await refresh(t, { refresh_token: t.access_token }))).toBe('invalid_grant')
    expect(await works(t.refresh_token)).toBe(401)
    await setDate(t.refresh_token, 'expiresAt', -1)
    expect(await errorOf(await refresh(t))).toBe('invalid_grant')
  })

  it('names other mistakes the standard way', async () => {
    const client = await newClient()
    expect(await errorOf(await token({ client_id: client, grant_type: 'password' }))).toBe('unsupported_grant_type')
    expect(await errorOf(await token({ client_id: client, grant_type: 'refresh_token' }))).toBe('invalid_request')
    const unknown = await token({ client_id: 'x', grant_type: 'refresh_token' })
    expect(unknown.status).toBe(401)
    expect(await errorOf(unknown)).toBe('invalid_client')
    const t = await connect('editor')
    expect(await errorOf(await refresh(t, { resource: 'https://other.example/mcp' }))).toBe('invalid_target')
  })
})

describe('Taking access away', () => {
  const as = async (who: Role) => ({
    ...(await payload.findByID({ collection: 'users', id: ids[who] })),
    collection: 'users' as const,
  })

  it('people see and revoke their own connections; admins see and revoke all', async () => {
    const mine = await connect('editor')
    const theirs = await connect('other')
    const seenBy = async (who: Role) => {
      const { docs } = await payload.find({
        collection: 'mcp-connections',
        overrideAccess: false,
        user: await as(who),
        depth: 0,
        pagination: false,
      })
      return new Set(docs.map((d) => d.user))
    }
    expect(await seenBy('editor')).toEqual(new Set([ids.editor]))
    expect([...(await seenBy('admin'))]).toEqual(expect.arrayContaining([ids.editor, ids.other]))
    await expect(payload.find({ collection: 'mcp-connections', overrideAccess: false })).rejects.toThrow()

    const revoke = async (by: Role, owner: Role) =>
      payload.delete({
        collection: 'mcp-connections',
        where: { user: { equals: ids[owner] } },
        overrideAccess: false,
        user: await as(by),
      })
    await revoke('editor', 'other')
    expect(await works(theirs.access_token)).toBe(200)
    await revoke('admin', 'other')
    expect(await works(theirs.access_token)).toBe(401)
    expect(await errorOf(await refresh(theirs))).toBe('invalid_grant')
    await revoke('editor', 'editor')
    expect(await works(mine.access_token)).toBe(401)
  })

  it('nobody can make or read tokens through the API', async () => {
    const admin = await as('admin')
    await expect(
      payload.find({ collection: 'mcp-oauth-grants', overrideAccess: false, user: admin }),
    ).rejects.toThrow()
    await expect(
      payload.create({
        collection: 'mcp-connections',
        overrideAccess: false,
        user: admin,
        data: { app: 'x', expiresAt: new Date().toISOString() },
      }),
    ).rejects.toThrow()
  })

  it('a person whose role is gone loses access', async () => {
    const t = await connect('other')
    const roles = (value: string[]) =>
      payload.db.updateOne({ collection: 'users', id: ids.other, data: { roles: value } })
    await roles([])
    expect(await works(t.access_token)).toBe(401)
    expect(await errorOf(await refresh(t))).toBe('invalid_grant')
    await roles(['editor'])
    expect(await works(t.access_token)).toBe(200)
  })

  it('removing a person ends their connections, unused codes and API keys', async () => {
    const t = await connect('leaver')
    const pending = await getCode('leaver')
    const key = await makeKey('leaver')
    expect(await works(key)).toBe(200)
    await payload.delete({ collection: 'users', id: ids.leaver })
    expect(await works(t.access_token)).toBe(401)
    expect(await works(key)).toBe(401)
    expect(await errorOf(await refresh(t))).toBe('invalid_grant')
    expect(await errorOf(await swap(pending))).toBe('invalid_grant')
  })
})

async function makeKey(who: Role) {
  const key = randomUUID()
  await payload.create({
    collection: 'payload-mcp-api-keys',
    data: { user: ids[who], label: 'test', enableAPIKey: true, apiKey: key },
  })
  return key
}

describe('API keys', () => {
  it('still work, and offer the same tools as a sign-in', async () => {
    const names = async (auth: string) =>
      [...(await (await mcp('tools/list', auth)).text()).matchAll(/"name":"(\w+)"/g)].map((m) => m[1]).sort()
    const viaKey = await names(await makeKey('editor'))
    const viaSignIn = await names((await connect('editor')).access_token)
    expect(viaKey.length).toBeGreaterThan(50)
    expect(viaSignIn).toEqual(viaKey)
    expect(await works(randomUUID())).toBe(401)
  })
})

describe('Leads', () => {
  const find = async (auth: string) =>
    (await mcp('tools/call', auth, { name: 'findLeads', arguments: { limit: 100, sort: '-createdAt' } })).text()

  it('admins can read them, never change them; editors are not offered them', async () => {
    const lead = await payload.create({
      collection: 'leads',
      data: { name: 'Lead For Claude Test', email: 'lead@test.local', source: 'contact' },
    })
    try {
      const admin = [(await connect('admin')).access_token, await makeKey('admin')]
      const editor = [(await connect('editor')).access_token, await makeKey('editor')]
      for (const auth of admin) {
        const tools = await (await mcp('tools/list', auth)).text()
        expect(tools).toContain('"findLeads"')
        expect(tools).not.toMatch(/"(create|update|delete)Leads"/)
        expect(await find(auth)).toContain('Lead For Claude Test')
      }
      for (const auth of editor) {
        expect(await (await mcp('tools/list', auth)).text()).not.toContain('Leads"')
        expect(await find(auth)).not.toContain('Lead For Claude Test')
      }
    } finally {
      await payload.delete({ collection: 'leads', id: lead.id })
    }
  })
})

describe('Promotion popup', () => {
  it('can be prepared in both languages while switched off', async () => {
    const auth = (await connect('editor')).access_token
    const call = async (name: string, args: Record<string, unknown>) =>
      (await mcp('tools/call', auth, { name, arguments: args })).text()
    const before = await payload.findGlobal({ slug: 'promo-popup', locale: 'all', depth: 0 })
    try {
      await call('updatePromoPopup', {
        locale: 'en',
        enabled: false,
        title: 'Offer for tests',
        linkType: 'custom',
        url: '/plans',
        buttonLabel: 'See the plans',
      })
      await call('updatePromoPopup', { locale: 'ar', title: 'عرض للاختبار', buttonLabel: 'الباقات' })

      const saved = await payload.findGlobal({ slug: 'promo-popup', locale: 'all', depth: 0 })
      expect(saved).toMatchObject({
        enabled: false,
        title: { en: 'Offer for tests', ar: 'عرض للاختبار' },
        buttonLabel: { en: 'See the plans', ar: 'الباقات' },
        linkType: 'custom',
        url: '/plans',
      })
      expect(await call('findPromoPopup', { locale: 'en' })).toContain('Offer for tests')
    } finally {
      for (const locale of ['en', 'ar'] as const) {
        const text = (field: unknown) => (field as Record<string, string> | null | undefined)?.[locale] ?? null
        await payload.updateGlobal({
          slug: 'promo-popup',
          locale,
          data: {
            enabled: before.enabled,
            linkType: before.linkType,
            url: before.url,
            title: text(before.title),
            buttonLabel: text(before.buttonLabel),
          },
        })
      }
    }
  })

  it('asks for the page refresh before the response is returned', async () => {
    // Next.js drops a revalidatePath call made after the route handler has returned.
    const auth = (await connect('editor')).access_token
    revalidatePath.mockClear()
    const res = await mcp('tools/call', auth, {
      name: 'updatePromoPopup',
      arguments: { locale: 'en', enabled: false },
    })
    expect(revalidatePath).toHaveBeenCalledWith('/', 'layout')
    expect(await res.text()).toContain('updated successfully')
  })
})
