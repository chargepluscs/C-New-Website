import { contentCollection } from './_shared'

export const Testimonials = contentCollection({
  slug: 'testimonials',
  singular: 'Testimonial',
  plural: 'Testimonials',
  group: 'Proof',
  useAsTitle: 'name',
  columns: ['name', 'company', 'order', 'isPlaceholder'],
  fields: [
    { name: 'quote', type: 'textarea', required: true, localized: true },
    {
      type: 'row',
      fields: [
        {
          name: 'name',
          type: 'text',
          required: true,
          localized: true,
          admin: { description: 'Person, or their role if they prefer not to be named' },
        },
        { name: 'company', type: 'text', localized: true },
      ],
    },
    { name: 'photo', type: 'upload', relationTo: 'media' },
  ],
})
