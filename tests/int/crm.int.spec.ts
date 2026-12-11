import { createServer, type IncomingMessage, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'

import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { CpmError, cpmConfig, externalId, pushLead, toCpmLead, type CpmConfig } from '@/lib/crm/cp-manager'
import { MAX_ATTEMPTS, leadToCrmInput, nextAttemptAt, syncLead, syncPending } from '@/lib/crm/sync'
import config from '@/payload.config'

/**
 * §12.2 Stage 12: lead → CP Manager. CP Manager's API isn't confirmed yet, so this runs against
 * a mock server that behaves the way we assume it will (docs/CP_MANAGER.md).
 */
type Received = { headers: IncomingMessage['headers']; body: Record<string, unknown> }

/** A fake CP Manager: idempotent by Idempotency-Key, can be told to fail. */
function mockCpm() {
  const received: Received[] = []
  const byKey = new Map<string, string>()
  const state = { failWith: 0 as number, failTimes: 0, nextId: 1000 }
  const server: Server = createServer((req, res) => {
    let raw = ''
    req.on('data', (c) => (raw += c))
    req.on('end', () => {
      const body = JSON.parse(raw || '{}') as Record<string, unknown>
      received.push({ headers: req.headers, body })
      if (req.headers.authorization !== 'Bearer test-key') {
        res.writeHead(401).end('{"error":"unauthorised"}')
        return
      }
      if (state.failTimes > 0) {
        state.failTimes--
        res.writeHead(state.failWith).end('{"error":"down"}')
        return
      }
      const key = String(req.headers['idempotency-key'])
      const id = byKey.get(key) ?? `L${state.nextId++}`
      const created = !byKey.has(key)
      byKey.set(key, id)
      res.writeHead(created ? 201 : 200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ data: { id } }))
    })
  })
  return { server, received, byKey, state }
}

let payload: Payload
let cpm: ReturnType<typeof mockCpm>
let cfg: CpmConfig
const leadIds: number[] = []

async function newLead(extra: Record<string, unknown> = {}) {
  const lead = await payload.create({
    collection: 'leads',
    overrideAccess: true,
    data: {
      name: 'Karim Fawzy',
      company: 'Nile Plastics',
      email: 'karim@nile-plastics.example',
      phone: '+201001234567',
      source: 'quiz',
      governorate: 'giza',
      emailVerified: true,
      locale: 'en',
      quizScore: 54,
      quizBand: 'at-risk',
      quizAnswers: { answers: {}, areas: { backup: 17, security: 50 }, priorities: ['backup'] },
      crm: { status: 'pending' },
      ...extra,
    },
  })
  leadIds.push(lead.id)
  return lead
}
const crmOf = async (id: number) =>
  (await payload.findByID({ collection: 'leads', id, overrideAccess: true, depth: 0 })).crm

describe('CP Manager sync', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    cpm = mockCpm()
    await new Promise<void>((r) => cpm.server.listen(0, '127.0.0.1', r))
    const { port } = cpm.server.address() as AddressInfo
    cfg = cpmConfig({ CPM_BASE_URL: `http://127.0.0.1:${port}/`, CPM_API_KEY: 'test-key', CPM_TIMEOUT_MS: '2000' } as unknown as NodeJS.ProcessEnv)!
  })
  afterAll(async () => {
    cpm.server.close()
    if (leadIds.length) await payload.delete({ collection: 'leads', where: { id: { in: leadIds } }, overrideAccess: true })
  })
  beforeEach(() => {
    cpm.received.length = 0
    cpm.state.failTimes = 0
  })

  it('is off without CPM_BASE_URL', async () => {
    expect(cpmConfig({} as unknown as NodeJS.ProcessEnv)).toBeNull()
    const lead = await newLead()
    expect(await syncLead(payload, lead.id, { config: null })).toEqual({ status: 'off' })
    expect((await crmOf(lead.id))?.status).toBe('off')
    await expect(pushLead(leadToCrmInput(lead), null)).rejects.toBeInstanceOf(CpmError)
  })

  it('maps a lead to the CP Manager body', async () => {
    const lead = await newLead({ industry: 'manufacturing', painPoints: ['backups', 'cost'] })
    const body = toCpmLead(leadToCrmInput(lead))
    expect(body).toMatchObject({
      externalId: `chargepluscs-lead-${lead.id}`,
      contact: { name: 'Karim Fawzy', email: 'karim@nile-plastics.example', phone: '+201001234567' },
      company: { name: 'Nile Plastics' },
      campaign: { source: 'quiz', locale: 'en' },
      customFields: { quizScore: 54, quiz_backup: 17, quiz_security: 50 },
    })
    expect(body.tags).toEqual(expect.arrayContaining(['website', 'source:quiz', 'email-verified', 'governorate:giza']))
    expect(body.description).toContain('Pain points: backups, cost')
    expect(body.description).toContain('IT health check: 54/100 (at-risk)')
  })

  it('syncs a lead and stores the CP Manager ID', async () => {
    const lead = await newLead()
    const r = await syncLead(payload, lead.id, { config: cfg })
    expect(r).toMatchObject({ status: 'synced', cpmId: expect.stringMatching(/^L\d+$/) })
    expect(cpm.received).toHaveLength(1)
    expect(cpm.received[0]!.headers['idempotency-key']).toBe(externalId(lead.id))
    expect(await crmOf(lead.id)).toMatchObject({ status: 'synced', cpmId: r.cpmId, attempts: 1, lastError: null })
    // Already synced: nothing is sent again.
    await syncLead(payload, lead.id, { config: cfg })
    expect(cpm.received).toHaveLength(1)
  })

  it('a resend of the same lead does not create a duplicate (idempotency key)', async () => {
    const lead = await newLead()
    const first = await pushLead(leadToCrmInput(lead), cfg)
    const again = await pushLead(leadToCrmInput(lead), cfg)
    expect(again.id).toBe(first.id)
    expect([...cpm.byKey.keys()].filter((k) => k === externalId(lead.id))).toHaveLength(1)
  })

  it('CP Manager down: the lead waits with backoff, then the sweep syncs it once it is back', async () => {
    const lead = await newLead()
    cpm.state.failWith = 503
    cpm.state.failTimes = 1
    const r = await syncLead(payload, lead.id, { config: cfg })
    expect(r.status).toBe('pending')
    const crm = await crmOf(lead.id)
    expect(crm).toMatchObject({ status: 'pending', attempts: 1, lastError: expect.stringContaining('503') })
    const wait = new Date(crm!.nextAttemptAt!).getTime() - Date.now()
    expect(wait).toBeGreaterThan(9 * 60_000)
    expect(wait).toBeLessThanOrEqual(10 * 60_000)

    // Not due yet: the sweep leaves it alone (it only syncs leads never tried before).
    await syncPending(payload, { config: cfg })
    expect(await crmOf(lead.id)).toMatchObject({ status: 'pending', attempts: 1 })
    // Ten minutes later it is retried and goes through.
    const later = new Date(Date.now() + 11 * 60_000)
    const sweep = await syncPending(payload, { config: cfg, now: later })
    expect(sweep.synced).toBeGreaterThanOrEqual(1)
    expect(await crmOf(lead.id)).toMatchObject({ status: 'synced', attempts: 2, lastError: null })
  })

  it('backoff doubles up to 12 hours; after 8 tries it gives up; "Retry sync" still works', async () => {
    const now = Date.UTC(2026, 11, 11)
    expect(new Date(nextAttemptAt(1, now)).getTime() - now).toBe(10 * 60_000)
    expect(new Date(nextAttemptAt(3, now)).getTime() - now).toBe(40 * 60_000)
    expect(new Date(nextAttemptAt(MAX_ATTEMPTS, now)).getTime() - now).toBe(12 * 60 * 60_000)

    const lead = await newLead({ crm: { status: 'pending', attempts: MAX_ATTEMPTS - 1 } })
    cpm.state.failWith = 500
    cpm.state.failTimes = 1
    expect((await syncLead(payload, lead.id, { config: cfg })).status).toBe('failed')
    expect(await crmOf(lead.id)).toMatchObject({ status: 'failed', attempts: MAX_ATTEMPTS, nextAttemptAt: null })
    // Given up: the sweep and automatic retries skip it…
    expect((await syncLead(payload, lead.id, { config: cfg })).status).toBe('failed')
    // …but the admin button tries again.
    expect((await syncLead(payload, lead.id, { config: cfg, manual: true })).status).toBe('synced')
  })

  it('a rejected lead (4xx) fails at once and is not retried', async () => {
    const lead = await newLead()
    cpm.state.failWith = 422
    cpm.state.failTimes = 1
    expect((await syncLead(payload, lead.id, { config: cfg })).status).toBe('failed')
    expect(await crmOf(lead.id)).toMatchObject({ status: 'failed', attempts: 1, lastError: expect.stringContaining('422') })
  })

  it('a wrong API key is not retried; an unreachable server is', async () => {
    const lead = await newLead()
    const bad = { ...cfg, apiKey: 'wrong' }
    expect((await syncLead(payload, lead.id, { config: bad })).status).toBe('failed')
    const lead2 = await newLead()
    const down = { ...cfg, baseUrl: 'http://127.0.0.1:9' }
    expect((await syncLead(payload, lead2.id, { config: down })).status).toBe('pending')
  })

  it('spam is never sent', async () => {
    const lead = await newLead({ status: 'spam' })
    await syncLead(payload, lead.id, { config: cfg })
    expect(cpm.received).toHaveLength(0)
  })
})
