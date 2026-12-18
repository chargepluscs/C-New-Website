import { contentCollection } from './_shared'

export const FAQs = contentCollection({
  slug: 'faqs',
  singular: 'FAQ',
  plural: 'FAQs',
  group: 'Company',
  useAsTitle: 'question',
  columns: ['question', 'topic', 'order', 'isPlaceholder'],
  fields: [
    { name: 'question', type: 'text', required: true, localized: true },
    { name: 'answer', type: 'textarea', required: true, localized: true },
    {
      name: 'topic',
      type: 'select',
      defaultValue: 'general',
      options: [
        { label: 'General', value: 'general' },
        { label: 'Plans & pricing', value: 'plans' },
        { label: 'Services', value: 'services' },
        { label: 'Products', value: 'products' },
        { label: 'Careers', value: 'careers' },
        { label: 'DPRS', value: 'dprs' },
      ],
    },
    {
      name: 'services',
      type: 'relationship',
      relationTo: 'services',
      hasMany: true,
      admin: { description: 'Also show on these service pages' },
    },
  ],
})
