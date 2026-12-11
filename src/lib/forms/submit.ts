import type { Payload } from 'payload'

import { cpmConfig } from '@/lib/crm/cp-manager'
import { initialCrmStatus, syncLead } from '@/lib/crm/sync'
import { renderEmail } from '@/lib/mail/layout'
import { sendMail } from '@/lib/mail/transport'

import type { FieldErrors, FormDefinition, SubmissionMeta } from './types'

/**
 * The shared submission path: validate, save the lead, then email Charge+ (Reply-To: the
 * visitor), then the optional auto-reply. The lead is saved first and flagged if the email
 * fails, so a mail outage never loses a lead. Then the lead goes to CP Manager (src/lib/crm),
 * in the background: a CRM outage never fails or slows the form.
 */

export function fieldErrors(error: { issues: { path: PropertyKey[]; message: string }[] }): FieldErrors {
  const out: FieldErrors = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? '_form')
    out[key] ??= (issue.message as FieldErrors[string]) || 'required'
  }
  return out
}

/** Verified recipients for the form, else FALLBACK_NOTIFY_EMAIL, else nobody. */
export async function resolveRecipients(
  payload: Payload,
  def: FormDefinition,
  data: unknown,
): Promise<string[]> {
  let list: string[] = []
  try {
    list = await def.recipients(payload, data)
  } catch (err) {
    payload.logger.error({ err }, `recipients lookup failed for form ${def.id}`)
  }
  if (list.length) return list
  const fallback = (process.env.FALLBACK_NOTIFY_EMAIL || '').trim()
  return fallback ? fallback.split(',').map((s) => s.trim()).filter(Boolean) : []
}

export async function completeSubmission<D>(
  payload: Payload,
  def: FormDefinition,
  data: D,
  meta: SubmissionMeta,
): Promise<{ leadId: number; notified: boolean; result?: Record<string, unknown> }> {
  const crmConfig = cpmConfig()
  const lead = await payload.create({
    collection: 'leads',
    overrideAccess: true,
    data: {
      ...(await def.toLead(data, meta, payload)),
      emailVerified: meta.emailVerified,
      ipCountry: meta.ipCountry,
      locale: meta.locale,
      pageUrl: meta.pageUrl,
      notification: { status: 'pending' },
      crm: initialCrmStatus(crmConfig),
    },
  })

  let notified = false
  const to = await resolveRecipients(payload, def, data)
  try {
    if (!to.length) throw new Error('No verified recipient and FALLBACK_NOTIFY_EMAIL is empty')
    const n = await def.notification(data, meta, lead.id, payload)
    const { html, text } = renderEmail({
      locale: 'en',
      title: n.title,
      rows: n.rows,
      message: n.message,
      preheader: n.subject,
    })
    await sendMail({ to, subject: n.subject, html, text, replyTo: def.emailOf(data) })
    notified = true
    await payload.update({
      collection: 'leads',
      id: lead.id,
      overrideAccess: true,
      data: { notification: { status: 'sent', sentTo: to.join(', '), sentAt: new Date().toISOString() } },
    })
  } catch (err) {
    payload.logger.error({ err }, `lead ${lead.id} (${def.id}) saved but not emailed`)
    await payload
      .update({
        collection: 'leads',
        id: lead.id,
        overrideAccess: true,
        data: {
          notification: {
            status: 'failed',
            sentTo: to.join(', '),
            error: err instanceof Error ? err.message.slice(0, 1000) : String(err),
          },
        },
      })
      .catch(() => undefined)
  }

  if (def.autoReply) {
    try {
      const reply = await def.autoReply(payload, data, meta)
      if (reply) {
        const { html, text } = renderEmail({ locale: meta.locale, ...reply })
        await sendMail({ to: def.emailOf(data), subject: reply.subject, html, text })
      }
    } catch (err) {
      payload.logger.warn({ err }, `auto-reply for lead ${lead.id} failed`)
    }
  }

  // Not awaited: syncLead never throws, and the crmSync job retries whatever this misses.
  if (crmConfig) void syncLead(payload, lead.id, { config: crmConfig })

  return { leadId: lead.id, notified, result: def.result?.(data, lead.id) }
}
