import { iconField } from '../fields'
import { contentCollection } from './_shared'

export const Industries = contentCollection({
  slug: 'industries',
  singular: 'Industry',
  plural: 'Industries',
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    { name: 'summary', type: 'textarea', required: true, localized: true },
    iconField(true),
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Real project photo (no stock). Shown on the industry tile and page.' },
    },
    { name: 'body', type: 'richText', localized: true },
    {
      name: 'challenges',
      type: 'array',
      labels: { singular: 'Challenge', plural: 'Challenges we solve' },
      fields: [
        { name: 'title', type: 'text', required: true, localized: true },
        { name: 'body', type: 'textarea', localized: true },
      ],
    },
    { name: 'services', type: 'relationship', relationTo: 'services', hasMany: true },
  ],
})
