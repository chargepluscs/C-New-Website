import type { Field } from 'payload'

import { iconField } from '../fields'
import { contentCollection } from './_shared'

/** Kept in the database (no schema change) but not edited any more: industries have no pages. */
const retired = (field: Field): Field =>
  ({ ...field, admin: { ...('admin' in field ? field.admin : {}), hidden: true } }) as Field

/**
 * Industries are tags on case studies: a badge on the card and story, and a filter on
 * /case-studies. They no longer have pages, so only the name (and slug) is edited. The old page
 * fields stay in the database, hidden, so nothing is lost; the required ones fill themselves in.
 */
export const Industries = contentCollection({
  slug: 'industries',
  singular: 'Industry',
  plural: 'Industries',
  columns: ['title', 'order'],
  extra: {
    admin: {
      description: 'Shown as a badge on case studies and as the industry filter on the case studies page.',
    },
  },
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    retired({
      name: 'summary',
      type: 'textarea',
      required: true,
      localized: true,
      hooks: { beforeValidate: [({ value, siblingData }) => value || siblingData?.title || '-'] },
    }),
    retired({ ...iconField(true), defaultValue: 'building' } as Field),
    retired({ name: 'image', type: 'upload', relationTo: 'media' }),
    retired({ name: 'body', type: 'richText', localized: true }),
    retired({
      name: 'challenges',
      type: 'array',
      fields: [
        { name: 'title', type: 'text', required: true, localized: true },
        { name: 'body', type: 'textarea', localized: true },
      ],
    }),
    retired({ name: 'services', type: 'relationship', relationTo: 'services', hasMany: true }),
  ],
})
