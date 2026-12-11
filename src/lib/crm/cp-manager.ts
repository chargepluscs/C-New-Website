/**
 * CP Manager (Charge+'s own CRM) adapter, §12.2 Stage 12. Server only.
 *
 * PROVISIONAL: CP Manager's real API isn't known yet. This targets a plain JSON endpoint
 * (POST {CPM_BASE_URL}{CPM_LEADS_PATH}, Bearer CPM_API_KEY, Idempotency-Key header) and is
 * tested against a mock server (tests/int/crm.int.spec.ts). Once the API is confirmed, only
 * `toCpmLead()` and `pushLead()` should need to change. Open questions: docs/CP_MANAGER.md.
 *
 * Sync is off while CPM_BASE_URL is empty: leads stay in Payload and email as before.
 */

export type CpmConfig = { baseUrl: string; apiKey: string; leadsPath: string; timeoutMs: number }

export function cpmConfig(env: NodeJS.ProcessEnv = process.env): CpmConfig | null {
  const baseUrl = (env.CPM_BASE_URL || '').trim().replace(/\/$/, '')
  if (!baseUrl) return null
  return {
    baseUrl,
    apiKey: (env.CPM_API_KEY || '').trim(),
    leadsPath: (env.CPM_LEADS_PATH || '/api/leads').trim(),
    timeoutMs: Number(env.CPM_TIMEOUT_MS) || 10_000,
  }
}

export const crmEnabled = (env: NodeJS.ProcessEnv = process.env) => cpmConfig(env) !== null

/** The lead fields the adapter reads (a Payload lead, flattened by src/lib/crm/sync.ts). */
export type CrmLeadInput = {
  id: number
  source: string
  name: string
  jobTitle?: string | null
  company?: string | null
  email?: string | null
  phone?: string | null
  emailVerified?: boolean | null
  governorate?: string | null
  locale?: string | null
  pageUrl?: string | null
  service?: string | null
  companySize?: string | null
  /** Everything else worth reading (answers, pain points, quiz score…), as text. */
  description: string
  quizScore?: number | null
  quizAreas?: Record<string, number> | null
  createdAt: string
}

/** The body sent to CP Manager. Field names are a guess until the API is confirmed. */
export type CpmLeadBody = {
  externalId: string
  source: string
  contact: { name: string; jobTitle: string | null; email: string | null; phone: string | null }
  company: { name: string | null; size: string | null }
  campaign: { source: string; service: string | null; pageUrl: string | null; locale: string | null }
  description: string
  tags: string[]
  customFields: Record<string, string | number | boolean | null>
  createdAt: string
}

export const externalId = (leadId: number) => `chargepluscs-lead-${leadId}`

export function toCpmLead(lead: CrmLeadInput): CpmLeadBody {
  const tags = ['website', `source:${lead.source}`]
  if (lead.emailVerified) tags.push('email-verified')
  if (lead.governorate) tags.push(`governorate:${lead.governorate}`)
  const customFields: CpmLeadBody['customFields'] = {}
  if (typeof lead.quizScore === 'number') customFields.quizScore = lead.quizScore
  for (const [area, score] of Object.entries(lead.quizAreas ?? {})) customFields[`quiz_${area}`] = score
  return {
    externalId: externalId(lead.id),
    source: 'website',
    contact: {
      name: lead.name,
      jobTitle: lead.jobTitle ?? null,
      email: lead.email ?? null,
      phone: lead.phone ?? null,
    },
    company: { name: lead.company ?? null, size: lead.companySize ?? null },
    campaign: {
      source: lead.source,
      service: lead.service ?? null,
      pageUrl: lead.pageUrl ?? null,
      locale: lead.locale ?? null,
    },
    description: lead.description,
    tags,
    customFields,
    createdAt: lead.createdAt,
  }
}

export class CpmError extends Error {
  constructor(
    message: string,
    /** Worth trying again later (network, timeout, 429, 5xx). */
    readonly retryable: boolean,
    readonly status?: number,
  ) {
    super(message)
    this.name = 'CpmError'
  }
}

/**
 * Sends one lead and returns CP Manager's ID for it. The lead's ID goes as the idempotency key
 * (and `externalId`), so retrying the same lead never creates a duplicate.
 */
export async function pushLead(
  lead: CrmLeadInput,
  config: CpmConfig | null = cpmConfig(),
  fetchImpl: typeof fetch = fetch,
): Promise<{ id: string }> {
  if (!config) throw new CpmError('CP Manager sync is off (CPM_BASE_URL is empty)', false)
  let res: Response
  try {
    res = await fetchImpl(`${config.baseUrl}${config.leadsPath}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}),
        'Idempotency-Key': externalId(lead.id),
      },
      body: JSON.stringify(toCpmLead(lead)),
      signal: AbortSignal.timeout(config.timeoutMs),
      cache: 'no-store',
    })
  } catch (err) {
    throw new CpmError(`CP Manager unreachable: ${(err as Error).message}`, true)
  }
  const text = await res.text().catch(() => '')
  if (!res.ok) {
    const retryable = res.status === 408 || res.status === 429 || res.status >= 500
    throw new CpmError(`CP Manager answered ${res.status}: ${text.slice(0, 300)}`, retryable, res.status)
  }
  let id: unknown
  try {
    const body = JSON.parse(text) as { id?: unknown; data?: { id?: unknown } }
    id = body.id ?? body.data?.id
  } catch {
    // fall through
  }
  if ((typeof id !== 'string' && typeof id !== 'number') || id === '') {
    throw new CpmError('CP Manager accepted the lead but returned no ID', true, res.status)
  }
  return { id: String(id) }
}
