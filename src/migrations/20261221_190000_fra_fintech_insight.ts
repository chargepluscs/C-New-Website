import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-sqlite'

import { ar, category, cover, coverAlt, en, services } from './data/fra-fintech-insight-2026-12-21'

/**
 * Data migration (2026-12-21): the "FRA compliance for fintech in Egypt" insight (EN + AR) with its
 * cover. General guidance on Law 5/2022 and FRA Decrees 139–141; no client information.
 * Safe to run on any copy of the database: skipped when a post with this slug exists.
 */

const SLUG = 'fra-fintech-compliance-egypt'

async function idOf(payload: MigrateUpArgs['payload'], req: MigrateUpArgs['req'], collection: 'services' | 'post-categories', slug: string) {
  const doc = (await payload.find({ collection, where: { slug: { equals: slug } }, limit: 1, depth: 0, req })).docs[0]
  return doc?.id
}

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const { totalDocs } = await payload.count({ collection: 'posts', where: { slug: { equals: SLUG } }, req })
  if (totalDocs) return

  const data = Buffer.from(cover, 'base64')
  const media = await payload.create({
    collection: 'media',
    locale: 'en',
    data: { alt: coverAlt[0] },
    file: { data, mimetype: 'image/webp', name: 'fra-fintech-cover.webp', size: data.length },
    req,
  })
  await payload.update({ collection: 'media', id: media.id, locale: 'ar', data: { alt: coverAlt[1] }, req })

  const relatedServices = (await Promise.all(services.map((s) => idOf(payload, req, 'services', s)))).filter(
    (x): x is number => typeof x === 'number',
  )
  const shared = {
    _status: 'published' as const,
    coverImage: media.id,
    category: await idOf(payload, req, 'post-categories', category),
    relatedServices,
    isPlaceholder: false,
  }
  const post = await payload.create({
    collection: 'posts',
    locale: 'en',
    data: { ...en, ...shared, generateSlug: false } as never,
    req,
  })
  await payload.update({
    collection: 'posts',
    id: post.id,
    locale: 'ar',
    data: { title: ar.title, excerpt: ar.excerpt, body: ar.body, _status: 'published' } as never,
    req,
  })
  payload.logger.info(`fra fintech insight: added (post ${post.id})`)
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Content migration: nothing is removed on rollback (delete the post in /admin if needed).
}
