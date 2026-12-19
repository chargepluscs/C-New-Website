/**
 * Brings the partner strip up to date on an existing database: removes retired partners
 * (Microsoft, Dell, HP, Grandstream, Odoo), adds missing ones (LDC, QuantaCrypto), and gives every partner its official logo and website.
 * Also adds "PQC Armor" (QuantaCrypto) to the Cybersecurity & Data Protection service's "What's included"
 * and its "At a glance" key points.
 * Safe to re-run; a logo already set in the admin is kept, and existing included rows are left as they are.
 *
 *   npm run seed:partners
 *
 * Back the database up first:  node scripts/backup-db.mjs <db file> <folder>
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { getPayload } from 'payload'

import config from '../payload.config'
import { partners, pqcArmorIncluded, pqcArmorPoint, removedPartners } from './content'

const ctx = { disableRevalidate: true }
type Doc = { id: number; name?: string; slug?: string; logo?: unknown }

const payload = await getPayload({ config })
const log = (m: string) => payload.logger.info(`[partners] ${m}`)

async function uploadLogo(slug: string, name: string) {
  const data = await readFile(path.join(process.cwd(), `public/partners/${slug}.png`))
  const doc = (await payload.create({
    collection: 'media',
    locale: 'en',
    data: { alt: `${name} logo`, isPlaceholder: false },
    file: { data, name: `${slug}.png`, mimetype: 'image/png', size: data.length },
    context: ctx,
  } as never)) as unknown as Doc
  await payload.update({ collection: 'media', id: doc.id, locale: 'ar', data: { alt: `شعار ${name}` }, context: ctx } as never)
  return doc.id
}

try {
  log(`database: ${process.env.DATABASE_URL || 'file:./data/chargeplus.db'}`)
  const existing = (await payload.find({ collection: 'partners', locale: 'en', limit: 500, depth: 0, pagination: false }))
    .docs as unknown as Doc[]
  const key = (s?: string) => (s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')

  for (const d of existing) {
    if (removedPartners.some((r) => key(d.name) === key(r))) {
      await payload.delete({ collection: 'partners', id: d.id, context: ctx })
      // Its logo was only used here; drop it too so the media library stays clean.
      const logoId = typeof d.logo === 'object' && d.logo ? (d.logo as Doc).id : (d.logo as number | undefined)
      if (logoId) await payload.delete({ collection: 'media', id: logoId, context: ctx }).catch(() => {})
      log(`removed ${d.name}`)
    }
  }

  for (const p of partners) {
    const found = existing.find(
      (d) => d.slug === p.slug || key(d.name) === key(p.name) || key(d.name).startsWith(key(p.slug)),
    )
    if (found) {
      const data: Record<string, unknown> = { order: p.order, website: p.website, isPlaceholder: false }
      if (!found.logo) data.logo = await uploadLogo(p.slug, p.name)
      await payload.update({ collection: 'partners', id: found.id, locale: 'en', data, context: ctx } as never)
      log(`updated ${found.name}${data.logo ? ' (logo added)' : ''}`)
    } else {
      const logo = await uploadLogo(p.slug, p.name)
      const created = (await payload.create({
        collection: 'partners',
        locale: 'en',
        data: { name: p.name, slug: p.slug, website: p.website, order: p.order, logo, isPlaceholder: false, generateSlug: false },
        context: ctx,
      } as never)) as unknown as Doc
      await payload.update({ collection: 'partners', id: created.id, locale: 'ar', data: { name: p.name }, context: ctx } as never)
      log(`added ${p.name}`)
    }
  }

  // PQC Armor row on the Cybersecurity & Data Protection service, after the existing rows.
  type Row = { id?: string; title?: string; body?: string }
  const find = { collection: 'services', where: { slug: { equals: 'cybersecurity' } }, limit: 1, depth: 0 } as const
  const svcEn = (await payload.find({ ...find, locale: 'en' })).docs[0] as unknown as (Doc & { included?: Row[] }) | undefined
  if (!svcEn) log('cybersecurity service not found; PQC Armor not added')
  else if ((svcEn.included ?? []).some((r) => /pqc armor/i.test(r.title ?? ''))) log('PQC Armor: already listed')
  else {
    const svcAr = (await payload.find({ ...find, locale: 'ar' })).docs[0] as unknown as { included?: Row[] }
    const [[enTitle, enBody], [arTitle, arBody]] = pqcArmorIncluded
    const updated = (await payload.update({
      collection: 'services',
      id: svcEn.id,
      locale: 'en',
      data: { included: [...(svcEn.included ?? []), { title: enTitle, body: enBody }] },
      context: ctx,
    } as never)) as unknown as { included: Row[] }
    const arRows = [...(svcAr.included ?? []), { title: arTitle, body: arBody }]
    await payload.update({
      collection: 'services',
      id: svcEn.id,
      locale: 'ar',
      data: { included: arRows.map((r, i) => ({ ...r, id: updated.included[i]?.id })) },
      context: ctx,
    } as never)
    log('PQC Armor: added to Cybersecurity & Data Protection')
  }

  // PQC Armor key point ("At a glance" and the homepage tile), after the existing points.
  type Point = { id?: string; text?: string }
  const ptEn = (await payload.find({ ...find, locale: 'en' })).docs[0] as unknown as (Doc & { points?: Point[] }) | undefined
  if (ptEn && !(ptEn.points ?? []).some((p) => /pqc armor/i.test(p.text ?? ''))) {
    const ptAr = (await payload.find({ ...find, locale: 'ar' })).docs[0] as unknown as { points?: Point[] }
    const [enPoint, arPoint] = pqcArmorPoint
    const updated = (await payload.update({
      collection: 'services',
      id: ptEn.id,
      locale: 'en',
      data: { points: [...(ptEn.points ?? []), { text: enPoint }] },
      context: ctx,
    } as never)) as unknown as { points: Point[] }
    const arPoints = [...(ptAr.points ?? []), { text: arPoint }]
    await payload.update({
      collection: 'services',
      id: ptEn.id,
      locale: 'ar',
      data: { points: arPoints.map((p, i) => ({ ...p, id: updated.points[i]?.id })) },
      context: ctx,
    } as never)
    log('PQC Armor: added to the key points')
  } else if (ptEn) log('PQC Armor key point: already listed')
  log('done')
  process.exit(0)
} catch (err) {
  console.error(err)
  process.exit(1)
}
