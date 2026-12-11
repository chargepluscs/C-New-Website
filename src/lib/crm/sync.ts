import type { Payload } from 'payload'

import type { Lead } from '@/payload-types'

import { CpmError, cpmConfig, pushLead, type CpmConfig, type CrmLeadInput } from './cp-manager'

/**
 * Lead → CP Manager sync, §12.2 Stage 12. Server only.
 *
 * - After a form completes, the lead is pushed once (never failing the form).
 * - A Payload job (`crmSync`, every 10 minutes) retries leads still pending, with backoff
 *   (10 min, 20, 40 … capped at 12 h) up to MAX_ATTEMPTS tries; then the lead is marked failed.
 * - Staff can press "Retry sync" on a lead (POST /api/leads/:id/crm-retry) at any time.
 * - With CPM_BASE_URL empty, sync is off: new leads are marked "off" and nothing is sent.
 */

export const MAX_ATTEMPTS = 8
const BASE_DELAY_MS = 10 * 60_000
const MAX_DELAY_MS = 12 * 60 * 60_000

export type CrmStatus = 'off' | 'pending' | 'synced' | 'failed'

/** When to try again after `attempts` failed tries. */
export const nextAttemptAt = (attempts: number, now = Date.now()) =>
  new Date(now + Math.min(BASE_DELAY_MS * 2 ** Math.max(0, attempts - 1), MAX_DELAY_MS)).toISOString()

/** The status a brand-new lead starts with. */
export const initialCrmStatus = (config: CpmConfig | null = cpmConfig()): { status: CrmStatus } => ({
  status: config ? 'pending' : 'off',
})

const line = (label: string, value: unknown) =>
  value === null || value === undefined || value === '' || (Array.isArray(value) && !value.length)
    ? null
    : `${label}: ${Array.isArray(value) ? value.join(', ') : String(value)}`

/** Flattens a Payload lead into what the CP Manager adapter reads. */
export function leadToCrmInput(lead: Lead): CrmLeadInput {
  const service = typeof lead.service === 'object' && lead.service ? lead.service.slug : null
  const quiz = (lead.quizAnswers ?? null) as { areas?: Record<string, number> } | null
  const description = [
    lead.message,
    line('Topic', lead.topic),
    line('Industry', lead.industry),
    line('Sites', lead.sites),
    line('IT support today', lead.itSupport),
    line('Devices', lead.devices),
    line('Servers', lead.servers),
    line('Pain points', lead.painPoints),
    line('Preferred contact', lead.preferredContact),
    line('Best time', lead.bestTime),
    line('Visit', lead.visitType),
    typeof lead.quizScore === 'number' ? `IT health check: ${lead.quizScore}/100 (${lead.quizBand ?? ''})` : null,
    lead.relatedLead ? `Related website lead: #${typeof lead.relatedLead === 'object' ? lead.relatedLead.id : lead.relatedLead}` : null,
  ]
    .filter(Boolean)
    .join('\n')
  return {
    id: lead.id,
    source: lead.source,
    name: lead.name,
    jobTitle: lead.jobTitle,
    company: lead.company,
    email: lead.email,
    phone: lead.phone,
    emailVerified: lead.emailVerified,
    governorate: lead.governorate,
    locale: lead.locale,
    pageUrl: lead.pageUrl,
    service,
    companySize: lead.companySize,
    description,
    quizScore: lead.quizScore,
    quizAreas: quiz && typeof quiz === 'object' && !Array.isArray(quiz) ? (quiz.areas ?? null) : null,
    createdAt: lead.createdAt,
  }
}

export type SyncOutcome = { status: CrmStatus; cpmId?: string; error?: string }

/**
 * Pushes one lead and records the outcome on it. Never throws. `manual` (the admin button)
 * tries even a lead that already failed for good.
 */
export async function syncLead(
  payload: Payload,
  leadId: number,
  opts: { config?: CpmConfig | null; fetchImpl?: typeof fetch; manual?: boolean } = {},
): Promise<SyncOutcome> {
  const config = opts.config === undefined ? cpmConfig() : opts.config
  try {
    if (!config) {
      await setCrm(payload, leadId, { status: 'off', nextAttemptAt: null })
      return { status: 'off' }
    }
    const lead = await payload.findByID({ collection: 'leads', id: leadId, depth: 1, overrideAccess: true })
    if (lead.crm?.status === 'synced' && lead.crm.cpmId) return { status: 'synced', cpmId: lead.crm.cpmId }
    if (!opts.manual && lead.crm?.status === 'failed') return { status: 'failed', error: lead.crm.lastError ?? undefined }
    if (lead.status === 'spam') return { status: (lead.crm?.status as CrmStatus) ?? 'pending' }

    const attempts = (opts.manual ? 0 : (lead.crm?.attempts ?? 0)) + 1
    try {
      const { id } = await pushLead(leadToCrmInput(lead), config, opts.fetchImpl)
      await setCrm(payload, leadId, {
        status: 'synced',
        cpmId: id,
        attempts,
        lastError: null,
        syncedAt: new Date().toISOString(),
        nextAttemptAt: null,
      })
      return { status: 'synced', cpmId: id }
    } catch (err) {
      const error = err instanceof Error ? err.message.slice(0, 1000) : String(err)
      const retryable = err instanceof CpmError ? err.retryable : true
      const giveUp = !retryable || attempts >= MAX_ATTEMPTS
      await setCrm(payload, leadId, {
        status: giveUp ? 'failed' : 'pending',
        attempts,
        lastError: error,
        nextAttemptAt: giveUp ? null : nextAttemptAt(attempts),
      })
      payload.logger.warn({ err }, `lead ${leadId} not synced to CP Manager (try ${attempts}${giveUp ? ', giving up' : ''})`)
      return { status: giveUp ? 'failed' : 'pending', error }
    }
  } catch (err) {
    payload.logger.error({ err }, `CP Manager sync for lead ${leadId} crashed`)
    return { status: 'pending', error: err instanceof Error ? err.message : String(err) }
  }
}

async function setCrm(payload: Payload, id: number, crm: NonNullable<Lead['crm']>) {
  await payload.update({ collection: 'leads', id, overrideAccess: true, data: { crm }, context: { crmSync: true } })
}

/** The retry sweep the `crmSync` job runs: every lead due for another try. */
export async function syncPending(
  payload: Payload,
  opts: { config?: CpmConfig | null; fetchImpl?: typeof fetch; limit?: number; now?: Date } = {},
): Promise<{ tried: number; synced: number }> {
  const config = opts.config === undefined ? cpmConfig() : opts.config
  if (!config) return { tried: 0, synced: 0 }
  const now = (opts.now ?? new Date()).toISOString()
  const due = await payload.find({
    collection: 'leads',
    overrideAccess: true,
    depth: 0,
    limit: opts.limit ?? 50,
    sort: 'createdAt',
    pagination: false,
    where: {
      and: [
        { 'crm.status': { equals: 'pending' } },
        { status: { not_equals: 'spam' } },
        { or: [{ 'crm.nextAttemptAt': { exists: false } }, { 'crm.nextAttemptAt': { less_than_equal: now } }] },
      ],
    },
  })
  let synced = 0
  for (const lead of due.docs) {
    const r = await syncLead(payload, lead.id, { config, fetchImpl: opts.fetchImpl })
    if (r.status === 'synced') synced++
  }
  return { tried: due.docs.length, synced }
}
