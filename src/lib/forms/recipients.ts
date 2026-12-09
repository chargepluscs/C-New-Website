import type { Payload } from 'payload'

import type { RecipientEmail } from '@/payload-types'

/** The verified addresses among these recipient-emails (ids or populated docs). */
export async function verifiedEmails(
  payload: Payload,
  refs: (number | RecipientEmail)[] | null | undefined,
): Promise<string[]> {
  const ids = (refs ?? []).map((r) => (typeof r === 'number' ? r : r.id)).filter(Boolean)
  if (!ids.length) return []
  const res = await payload.find({
    collection: 'recipient-emails',
    where: { and: [{ id: { in: ids } }, { status: { equals: 'verified' } }] },
    depth: 0,
    limit: ids.length,
    overrideAccess: true,
  })
  return res.docs.map((d) => d.email)
}

/** Verified recipients of one of the SiteSettings → Form recipients fields. */
export async function settingsRecipients(
  payload: Payload,
  field: 'contact' | 'serviceRequests',
): Promise<string[]> {
  const s = await payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true })
  return verifiedEmails(payload, s.formRecipients?.[field])
}
