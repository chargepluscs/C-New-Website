import { contentCollection } from './_shared'

export const Plans = contentCollection({
  slug: 'plans',
  singular: 'Plan',
  plural: 'Plans',
  useAsTitle: 'name',
  fields: [
    { name: 'name', type: 'text', required: true, localized: true },
    {
      name: 'audience',
      type: 'text',
      localized: true,
      admin: { description: 'Who it is for, e.g. "Small offices, up to 15 users"' },
    },
    { name: 'description', type: 'textarea', localized: true },
    {
      type: 'row',
      fields: [
        {
          name: 'priceFromEgp',
          type: 'number',
          min: 0,
          admin: { description: 'Leave empty to show "Request a quote"' },
        },
        {
          name: 'priceNote',
          type: 'text',
          localized: true,
          admin: { description: 'Optional, e.g. "per user / month"' },
        },
        { name: 'popular', type: 'checkbox', admin: { description: 'Highlight as most popular' } },
      ],
    },
    {
      name: 'highlights',
      type: 'array',
      labels: { singular: 'Highlight', plural: 'Highlights (plan card)' },
      fields: [{ name: 'text', type: 'text', required: true, localized: true }],
    },
  ],
})
