import fs from 'fs'
import path from 'path'

import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-sqlite'

import { logos } from './data/client-logos-2026-12-18'

/**
 * Data migration (2026-12-18): adds seven client logos to the logo strip and swaps six existing
 * logos for versions with transparent backgrounds. Safe to run on any copy of the database:
 * clients that already exist (by English name) are skipped, and a logo file is only replaced when
 * the file on disk differs from the cleaned one.
 */

const newClients = [
  { key: 'hyde-park', en: 'Hyde Park Developments', ar: 'هايد بارك للتطوير العقاري', website: 'https://www.hydeparkdevelopments.com' },
  { key: 'promote-energy', en: 'Promote Energy', ar: 'بروموت إنرجي', website: 'https://promote-energy.com' },
  { key: 'sfa', en: 'SFA – Strategy Financial Advisors', ar: 'SFA – استراتيجي للاستشارات المالية', website: 'https://strategyfa.com' },
  { key: 'malaz', en: 'Malaz Consumer Finance', ar: 'ملاذ للتمويل الاستهلاكي', website: 'https://malaz-egy.com' },
  { key: 'veolia-water-technologies', en: 'Veolia Water Technologies', ar: 'فيوليا لتقنيات المياه', website: 'https://www.middle-east.veoliawatertechnologies.com' },
  { key: 'fcai-cairo-university', en: 'Faculty of Computers and Artificial Intelligence, Cairo University', ar: 'كلية الحاسبات والذكاء الاصطناعي – جامعة القاهرة', website: 'https://cu.edu.eg/ar/CU-Faculty-Profile-1.html' },
  { key: 'breccia', en: 'Breccia International Logistics', ar: 'بريشيا للخدمات اللوجستية الدولية', website: 'https://breccia-log.com' },
]

/** Existing media files (by filename) whose backgrounds were removed. */
const cleanedLogos = ['hassan-allam', 'egy-property', 'elbadr', 'am-medical', 'e-espresso', 'just-finance']

const fileOf = (key: string) => {
  const data = Buffer.from(logos[key], 'base64')
  return { data, mimetype: 'image/webp', name: `${key}.webp`, size: data.length }
}

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const mediaDir = path.resolve(process.env.MEDIA_DIR || 'media')

  // 1. Cleaned versions of existing logos.
  for (const key of cleanedLogos) {
    const found = await payload.find({
      collection: 'media',
      where: { filename: { equals: `${key}.webp` } },
      limit: 1,
      depth: 0,
      req,
    })
    const doc = found.docs[0]
    if (!doc) continue
    const file = fileOf(key)
    const onDisk = path.join(mediaDir, `${key}.webp`)
    if (fs.existsSync(onDisk) && fs.readFileSync(onDisk).equals(file.data)) continue
    fs.mkdirSync(mediaDir, { recursive: true })
    fs.writeFileSync(onDisk, file.data)
    await payload.update({ collection: 'media', id: doc.id, data: { filesize: file.size }, depth: 0, req })
    payload.logger.info(`client logos: replaced ${key}.webp`)
  }

  // 2. New clients.
  const existing = await payload.find({
    collection: 'clients',
    limit: 1000,
    pagination: false,
    depth: 0,
    locale: 'en',
    req,
  })
  const names = new Set(existing.docs.map((d) => d.name))
  let order = Math.max(0, ...existing.docs.map((d) => (d as { order?: number | null }).order ?? 0))

  for (const c of newClients) {
    if (names.has(c.en)) continue
    const media = await payload.create({
      collection: 'media',
      locale: 'en',
      data: { alt: `${c.en} logo` },
      file: fileOf(c.key),
      req,
    })
    await payload.update({ collection: 'media', id: media.id, locale: 'ar', data: { alt: `شعار ${c.ar}` }, req })
    order += 10
    const client = await payload.create({
      collection: 'clients',
      locale: 'en',
      data: { name: c.en, slug: c.key, logo: media.id, website: c.website, showInMarquee: true, order },
      req,
    })
    await payload.update({ collection: 'clients', id: client.id, locale: 'ar', data: { name: c.ar }, req })
    payload.logger.info(`client logos: added ${c.en}`)
  }
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Content migration: nothing is removed on rollback (delete clients in /admin if needed).
}
