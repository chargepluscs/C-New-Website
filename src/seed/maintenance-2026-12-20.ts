/**
 * Hardware & Software Maintenance rewrite, 20 Dec 2026:
 * - The service now leads with the Charge+ service center: computers, printers, monitors and servers
 *   repaired from the frame down to motherboard chipsets and micro-chips, with spare parts, assembly
 *   and a warranty. Trusted by Hassan Allam Sporting Club and Hyde Park Sporting Club.
 * - The Canon Medical case study is listed under Surveillance only (no longer under Maintenance).
 *
 * Content comes from src/seed/content.ts, so a fresh `npm run seed` gives the same result.
 *
 *   npm run seed:maintenance
 *
 * Safe to re-run. Overwrites admin edits to the maintenance service's summary, points, body and
 * "What's included". Back up first: node scripts/backup-db.mjs <db file> <folder>
 */
import { getPayload } from 'payload'

import config from '../payload.config'
import { caseStudies, services } from './content'

const ctx = { disableRevalidate: true }
const payload = await getPayload({ config })
const log = (m: string) => payload.logger.info(`[maintenance] ${m}`)

type Bi<T = string> = { en: T; ar: T }
type Doc = { id: number; _status?: string; points?: { id: string }[]; included?: { id: string }[] }

async function find(collection: 'services' | 'case-studies', slug: string) {
  const doc = (await payload.find({ collection, where: { slug: { equals: slug } }, limit: 1, depth: 0, draft: true } as never)).docs[0] as Doc | undefined
  if (!doc) throw new Error(`${collection} "${slug}" not found`)
  return doc
}

async function maintenance() {
  const s = services.find((x) => x.slug === 'maintenance')!
  const doc = await find('services', 'maintenance')
  const status = doc._status ?? 'published'
  const en = (await payload.update({
    collection: 'services',
    id: doc.id,
    locale: 'en',
    data: {
      summary: s.summary.en,
      points: s.points.map((p) => ({ text: (p.text as Bi).en })),
      body: (s.body as unknown as Bi<unknown>).en,
      included: s.included.map((i) => ({ title: i.title.en, body: i.body.en })),
      _status: status,
    },
    context: ctx,
    depth: 0,
  } as never)) as unknown as Doc
  await payload.update({
    collection: 'services',
    id: doc.id,
    locale: 'ar',
    data: {
      summary: s.summary.ar,
      points: s.points.map((p, i) => ({ id: en.points![i]!.id, text: (p.text as Bi).ar })),
      body: (s.body as unknown as Bi<unknown>).ar,
      included: s.included.map((it, i) => ({ id: en.included![i]!.id, title: it.title.ar, body: it.body.ar })),
      _status: status,
    },
    context: ctx,
    depth: 0,
  } as never)
  log(`service "maintenance" rewritten (id ${doc.id}), EN + AR`)
}

async function canon() {
  const study = caseStudies.find((c) => c.slug === 'canon-medical')
  const slugs = study?._services ?? ['surveillance']
  const ids = await Promise.all(slugs.map(async (slug) => (await find('services', slug)).id))
  const doc = await find('case-studies', 'canon-medical')
  await payload.update({
    collection: 'case-studies',
    id: doc.id,
    data: { services: ids, _status: doc._status ?? 'published' },
    context: ctx,
    depth: 0,
  } as never)
  log(`canon-medical: services → ${slugs.join(', ')} (id ${doc.id})`)
}

try {
  log(`database: ${process.env.DATABASE_URL || 'file:./data/chargeplus.db'}`)
  await maintenance()
  await canon()
  log('done')
  process.exit(0)
} catch (err) {
  console.error(err)
  process.exit(1)
}
