import { publishedOrStaff } from '../access'
import { contentCollection } from './_shared'

export const Posts = contentCollection({
  slug: 'posts',
  singular: 'Insight',
  plural: 'Insights',
  group: 'Insights',
  withOrder: false,
  columns: ['title', 'category', 'publishedAt', '_status', 'isPlaceholder'],
  extra: {
    defaultSort: '-publishedAt',
    versions: { drafts: true, maxPerDoc: 20 },
  },
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    { name: 'category', type: 'relationship', relationTo: 'post-categories' },
    { name: 'excerpt', type: 'textarea', required: true, localized: true },
    { name: 'coverImage', type: 'upload', relationTo: 'media' },
    { name: 'body', type: 'richText', localized: true },
    {
      type: 'row',
      fields: [
        {
          name: 'publishedAt',
          type: 'date',
          required: true,
          defaultValue: () => new Date().toISOString(),
        },
        { name: 'readingMinutes', type: 'number', min: 1, defaultValue: 5 },
        { name: 'author', type: 'relationship', relationTo: 'team' },
      ],
    },
    { name: 'relatedServices', type: 'relationship', relationTo: 'services', hasMany: true },
  ],
})

Posts.access = { ...Posts.access, read: publishedOrStaff }
