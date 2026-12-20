import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-sqlite'

import { caefsLogo } from './data/client-logo-caefs-2026-12-20'

/**
 * Data migration (2026-12-20): adds Crédit Agricole Egypt Finance Solutions (CAEFS) to the
 * clients and the logo strip. The logo is the Crédit Agricole mark with "CAEFS" written below it.
 * Safe to run on any copy of the database: skipped when a client with that English name exists.
 */

const NAME_EN = 'Crédit Agricole Egypt Finance Solutions (CAEFS)'
const NAME_AR = 'كريدي أجريكول مصر للحلول التمويلية (CAEFS)'

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const existing = await payload.find({
    collection: 'clients',
    limit: 1000,
    pagination: false,
    depth: 0,
    locale: 'en',
    req,
  })
  if (existing.docs.some((d) => d.name === NAME_EN)) return
  const order = Math.max(0, ...existing.docs.map((d) => (d as { order?: number | null }).order ?? 0)) + 10

  const data = Buffer.from(caefsLogo, 'base64')
  const media = await payload.create({
    collection: 'media',
    locale: 'en',
    data: { alt: 'CAEFS logo' },
    file: { data, mimetype: 'image/webp', name: 'caefs.webp', size: data.length },
    req,
  })
  await payload.update({ collection: 'media', id: media.id, locale: 'ar', data: { alt: 'شعار CAEFS' }, req })

  const client = await payload.create({
    collection: 'clients',
    locale: 'en',
    data: { name: NAME_EN, slug: 'caefs', logo: media.id, website: 'https://www.ca-egypt.com', showInMarquee: true, order },
    req,
  })
  await payload.update({ collection: 'clients', id: client.id, locale: 'ar', data: { name: NAME_AR }, req })
  payload.logger.info('caefs client: added')
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Content migration: nothing is removed on rollback (delete the client in /admin if needed).
}
