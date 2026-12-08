import { contentCollection } from './_shared'

export const PostCategories = contentCollection({
  slug: 'post-categories',
  singular: 'Insight category',
  plural: 'Insight categories',
  group: 'Insights',
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    { name: 'description', type: 'textarea', localized: true },
  ],
})
