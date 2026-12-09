import type { CollectionConfig, Field } from 'payload'

import { contentAccess } from '../access'
import { orderField, placeholderField, slug } from '../fields'
import { revalidateHooks } from '../hooks/revalidate'

type Options = {
  slug: string
  singular: string
  plural: string
  useAsTitle?: string
  group?: string
  columns?: string[]
  /** Adds the shared URL slug (default true). */
  withSlug?: boolean
  withOrder?: boolean
  fields: Field[]
  extra?: Partial<CollectionConfig>
}

/**
 * Content collection defaults: public read, staff write, slug, sort order, PLACEHOLDER marker,
 * cache purge on change. SEO fields are added by the SEO plugin (see payload.config.ts).
 */
export function contentCollection({
  slug: collectionSlug,
  singular,
  plural,
  useAsTitle = 'title',
  group = 'Content',
  columns,
  withSlug = true,
  withOrder = true,
  fields,
  extra,
}: Options): CollectionConfig {
  return {
    slug: collectionSlug,
    labels: { singular, plural },
    access: contentAccess,
    defaultSort: withOrder ? 'order' : '-createdAt',
    ...extra,
    // Merged, not replaced, by extra.admin.
    admin: {
      useAsTitle,
      group,
      defaultColumns: columns ?? [useAsTitle, ...(withOrder ? ['order'] : []), 'isPlaceholder'],
      ...extra?.admin,
    },
    hooks: {
      ...revalidateHooks,
      ...extra?.hooks,
    },
    fields: [
      ...fields,
      ...(withSlug ? [slug(useAsTitle)] : []),
      ...(withOrder ? [orderField] : []),
      placeholderField,
    ],
  }
}
