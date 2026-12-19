/**
 * Applies ./plans-content to a database that already has plans (20 Dec 2026):
 * - each plan (matched by slug) gets its tagline, audience, "best for" line, user limit, monthly
 *   visits, critical response time, card highlights and "why step up" reasons, in EN + AR;
 *   names, prices and the "popular" flag are left as they are
 * - the comparison table is rebuilt from scratch (visits and response times added, DPRS row kept)
 *
 * Safe to re-run. Overwrites admin edits to those plan fields and to the comparison rows.
 * Used by `npm run seed:plans` and by the 20261220 plans migration.
 */
import type { Payload, PayloadRequest } from 'payload'

import { resolve, withIds } from './helpers'
import { planDetails, planFeatureRows, planSlugs } from './plans-content'

const ctx = { disableRevalidate: true }
type Doc = { id: number } & Record<string, unknown>

export async function applyPlans(payload: Payload, req?: Partial<PayloadRequest>) {
  const log = (m: string) => payload.logger.info(`[plans] ${m}`)
  const common = { context: ctx, depth: 0, ...(req ? { req } : {}) }

  const planIds: number[] = []
  for (const slug of planSlugs) {
    const found = await payload.find({
      collection: 'plans',
      where: { slug: { equals: slug } },
      limit: 1,
      ...common,
    } as never)
    const doc = found.docs[0] as unknown as Doc | undefined
    if (!doc) {
      log(`plan "${slug}" not found, skipped`)
      continue
    }
    const data = planDetails[slug]
    const saved = (await payload.update({
      collection: 'plans',
      id: doc.id,
      locale: 'en',
      data: resolve(data, 'en') as never,
      ...common,
    } as never)) as unknown as Doc
    await payload.update({
      collection: 'plans',
      id: doc.id,
      locale: 'ar',
      data: withIds(resolve(data, 'ar'), saved) as never,
      ...common,
    } as never)
    planIds.push(doc.id)
    log(`plan "${slug}" updated (id ${doc.id})`)
  }
  if (planIds.length !== planSlugs.length) {
    log('not every plan was found, comparison table left as is')
    return
  }

  const { docs: old } = await payload.find({
    collection: 'plan-features',
    limit: 1000,
    pagination: false,
    ...common,
  } as never)
  for (const f of old as unknown as Doc[]) {
    await payload.delete({ collection: 'plan-features', id: f.id, ...common } as never)
  }

  for (const { _values, ...f } of planFeatureRows) {
    const values = _values.map((v, i) =>
      typeof v === 'string'
        ? { plan: planIds[i], availability: v }
        : { plan: planIds[i], availability: 'text', note: { __bi: true, en: v[0], ar: v[1] } },
    )
    const data = { ...f, values }
    const created = (await payload.create({
      collection: 'plan-features',
      locale: 'en',
      data: { ...(resolve(data, 'en') as object), isPlaceholder: false, generateSlug: false },
      ...common,
    } as never)) as unknown as Doc
    await payload.update({
      collection: 'plan-features',
      id: created.id,
      locale: 'ar',
      data: withIds(resolve(data, 'ar'), created) as never,
      ...common,
    } as never)
  }
  log(`comparison table: ${old.length} rows replaced by ${planFeatureRows.length}`)
}
