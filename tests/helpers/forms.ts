import type { Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config.js'

/**
 * Setup for form e2e specs: the seeded /contact page with its form block, a verified recipient
 * set in SiteSettings (restored afterwards), and a unique visitor IP per test so the per-IP
 * rate limits of one test don't spill into the next.
 */

export async function ensureContactFormBlock(): Promise<void> {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({ collection: 'pages', where: { slug: { equals: 'contact' } }, depth: 0, limit: 1 })
  const page = docs[0]
  if (!page || page.layout.some((b) => b.blockType === 'contactForm')) return
  const layout = [...page.layout]
  const at = layout.findIndex((b) => b.blockType === 'pageHero') + 1
  layout.splice(at, 0, { blockType: 'contactForm' })
  await payload.update({ collection: 'pages', id: page.id, data: { layout }, depth: 0 })
}

/** A verified recipient (created if needed) without emailing a code. */
export async function verifiedRecipient(email: string): Promise<number> {
  const payload = await getPayload({ config })
  const found = await payload.find({ collection: 'recipient-emails', where: { email: { equals: email } }, limit: 1 })
  const doc =
    found.docs[0] ??
    (await payload.create({ collection: 'recipient-emails', data: { email, label: 'e2e' }, context: { skipCode: true } }))
  if (doc.status !== 'verified') {
    await payload.update({
      collection: 'recipient-emails',
      id: doc.id,
      data: {},
      context: { recipientVerified: { by: 'e2e setup' } },
    })
  }
  return doc.id
}

type Recipients = { contact?: number[]; serviceRequests?: number[]; contactAutoReply?: boolean }

/**
 * Sets some SiteSettings → Form recipients fields and returns their previous values to restore.
 * Only the given keys are written, so specs running in parallel don't undo each other.
 */
export async function setFormRecipients(value: Recipients): Promise<Recipients> {
  const payload = await getPayload({ config })
  const s = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
  const ids = (v: unknown) => (Array.isArray(v) ? v.map((x) => (typeof x === 'object' ? x.id : x)) : [])
  const current: Recipients = {
    contact: ids(s.formRecipients?.contact),
    serviceRequests: ids(s.formRecipients?.serviceRequests),
    contactAutoReply: s.formRecipients?.contactAutoReply ?? true,
  }
  const keys = Object.keys(value) as (keyof Recipients)[]
  const previous = Object.fromEntries(keys.map((k) => [k, current[k]])) as Recipients
  await payload.updateGlobal({
    slug: 'site-settings',
    data: { formRecipients: value },
    context: { disableRevalidate: true },
  })
  return previous
}

let ipCounter = 0
/** A fresh fake visitor IP (TEST-NET-3), sent as X-Forwarded-For. */
export async function useFreshIp(page: Page): Promise<string> {
  const ip = `203.0.113.${(Date.now() / 1000 + ++ipCounter * 7) % 250 | 0}`
  await page.setExtraHTTPHeaders({ 'x-forwarded-for': ip })
  return ip
}

/** Wait out the form's minimum fill time (src/lib/forms/protect.ts MIN_FILL_MS). */
export const waitFillTime = (page: Page) => page.waitForTimeout(2700)

export async function leadsFor(email: string) {
  const payload = await getPayload({ config })
  return (await payload.find({ collection: 'leads', where: { email: { equals: email } }, overrideAccess: true, depth: 0 })).docs
}

export async function deleteLeads(emails: string[]) {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'leads', where: { email: { in: emails } }, overrideAccess: true })
}

/** Sets a service's own request recipients and returns the previous ones to restore. */
export async function setServiceRecipients(slug: string, ids: number[]): Promise<{ id: number; previous: number[] }> {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({ collection: 'services', where: { slug: { equals: slug } }, depth: 0, limit: 1 })
  const service = docs[0]
  if (!service) throw new Error(`service ${slug} not found (run npm run seed)`)
  const previous = (service.requestRecipients ?? []).map((r) => (typeof r === 'object' ? r.id : r))
  await payload.update({
    collection: 'services',
    id: service.id,
    data: { requestRecipients: ids },
    depth: 0,
    context: { disableRevalidate: true },
  })
  return { id: service.id, previous }
}
