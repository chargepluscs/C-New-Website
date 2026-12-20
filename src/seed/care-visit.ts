/**
 * Adds the "Care+ Visit" insight (20 Dec 2026) to an existing database: the six-monthly service
 * visit for a client's whole IT fleet (cleaning, servicing, new thermal paste), with the Care+ Visit
 * logo as its cover image.
 *
 * Content comes from src/seed/content.ts, so a fresh `npm run seed` gives the same result.
 *
 *   npm run seed:care-visit
 *
 * Safe to re-run: if the post already exists, only its YouTube video link is set (when missing).
 * Back up first: node scripts/backup-db.mjs <db file> <folder>
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { getPayload } from 'payload'

import config from '../payload.config'
import { posts } from './content'
import { resolve, withIds } from './helpers'

const ctx = { disableRevalidate: true }
type Doc = { id: number }

const payload = await getPayload({ config })
const log = (m: string) => payload.logger.info(`[care-visit] ${m}`)

async function idOf(collection: 'services' | 'post-categories', slug: string) {
  const doc = (await payload.find({ collection, where: { slug: { equals: slug } }, limit: 1, depth: 0, draft: true } as never))
    .docs[0] as Doc | undefined
  if (!doc) log(`${collection} "${slug}" not found, skipped`)
  return doc?.id
}

try {
  log(`database: ${process.env.DATABASE_URL || 'file:./data/chargeplus.db'}`)
  const { _category, _services, _cover, _real, ...p } = posts.find((x) => x.slug === 'care-plus-visit')!
  const { totalDocs } = await payload.count({ collection: 'posts', where: { slug: { equals: p.slug } } })
  if (totalDocs) {
    const doc = (await payload.find({ collection: 'posts', where: { slug: { equals: p.slug } }, limit: 1, depth: 0, draft: true } as never))
      .docs[0] as Doc & { videoUrl?: string | null; _status?: string }
    if (p.videoUrl && !doc.videoUrl) {
      await payload.update({
        collection: 'posts',
        id: doc.id,
        data: { videoUrl: p.videoUrl, _status: doc._status ?? 'published' },
        context: ctx,
        depth: 0,
      } as never)
      log(`post already exists (id ${doc.id}): video set to ${p.videoUrl}`)
    } else log('post already exists, nothing to do')
    process.exit(0)
  }

  let coverImage: number | undefined
  if (_cover) {
    const data = await readFile(path.join(process.cwd(), _cover.file))
    const media = (await payload.create({
      collection: 'media',
      locale: 'en',
      data: { alt: _cover.alt[0], isPlaceholder: false },
      file: { data, name: path.basename(_cover.file), mimetype: 'image/png', size: data.length },
      context: ctx,
    } as never)) as unknown as Doc
    await payload.update({ collection: 'media', id: media.id, locale: 'ar', data: { alt: _cover.alt[1] }, context: ctx } as never)
    coverImage = media.id
  }

  const relatedServices = (await Promise.all(_services.map((s) => idOf('services', s)))).filter(Boolean)
  const data = {
    ...p,
    _status: 'published',
    coverImage,
    category: await idOf('post-categories', _category),
    relatedServices,
  }
  const en = (await payload.create({
    collection: 'posts',
    locale: 'en',
    data: { ...(resolve(data, 'en') as object), isPlaceholder: !_real, generateSlug: false },
    context: ctx,
    depth: 0,
  } as never)) as unknown as Doc
  await payload.update({
    collection: 'posts',
    id: en.id,
    locale: 'ar',
    data: withIds(resolve(data, 'ar'), en) as never,
    context: ctx,
    depth: 0,
  } as never)
  log(`post "care-plus-visit" created (id ${en.id}), EN + AR, cover media ${coverImage}`)
  process.exit(0)
} catch (err) {
  console.error(err)
  process.exit(1)
}
