import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-sqlite'

import { ar } from './20261220_210000_caefs_case_study'

/**
 * Data migration (2026-12-20): rewrites the Arabic text of the CAEFS case study with left-to-right
 * isolates around "Charge+" and "Advance+", so they don't show as "+Charge" in right-to-left text.
 * Only needed where 20261220_210000 ran before that fix (staging); harmless elsewhere.
 */
const metaDescription = (s: string) => (s.length <= 160 ? s : `${s.slice(0, 157).replace(/\s+\S*$/, '')}…`)

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const doc = (
    await payload.find({ collection: 'case-studies', where: { slug: { equals: 'caefs' } }, limit: 1, depth: 0, locale: 'en', draft: true, req } as never)
  ).docs[0] as { id: number; metrics?: { id: string }[]; meta?: Record<string, unknown> } | undefined
  if (!doc) return
  const { metrics, metaTitle, ...fields } = ar
  await payload.update({
    collection: 'case-studies',
    id: doc.id,
    locale: 'ar',
    data: {
      ...fields,
      metrics: metrics.map((m, i) => ({ ...m, ...(doc.metrics?.[i] ? { id: doc.metrics[i].id } : {}) })),
      meta: { ...doc.meta, title: metaTitle, description: metaDescription(ar.summary) },
      _status: 'published',
    },
    context: { disableRevalidate: true },
    depth: 0,
    req,
  } as never)
  payload.logger.info('caefs case study: Arabic text updated')
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Content migration: nothing to undo.
}
