import { publishedOrStaff } from '../access'
import { contentCollection } from './_shared'

export const CaseStudies = contentCollection({
  slug: 'case-studies',
  singular: 'Case study',
  plural: 'Case studies',
  columns: ['title', 'client', 'featured', '_status', 'order', 'isPlaceholder'],
  // Drafts: a case study can be prepared (e.g. imported from the old site) before it goes live.
  extra: { versions: { drafts: true, maxPerDoc: 20 } },
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    {
      type: 'row',
      fields: [
        { name: 'client', type: 'text', required: true, localized: true },
        { name: 'clientLogo', type: 'upload', relationTo: 'media' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'industry', type: 'relationship', relationTo: 'industries' },
        { name: 'services', type: 'relationship', relationTo: 'services', hasMany: true },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'metric',
          type: 'text',
          required: true,
          localized: true,
          admin: { description: 'Headline number, e.g. "77" or "EGP 246K"' },
        },
        {
          name: 'metricLabel',
          type: 'text',
          required: true,
          localized: true,
          admin: { description: 'e.g. "IP cameras installed in 10 days"' },
        },
      ],
    },
    {
      name: 'detail',
      type: 'text',
      localized: true,
      admin: { description: 'Short facts line, e.g. "Cameras · NVRs · remote viewing"' },
    },
    { name: 'summary', type: 'textarea', localized: true },
    { name: 'coverImage', type: 'upload', relationTo: 'media' },
    { name: 'challenge', type: 'richText', localized: true },
    { name: 'solution', type: 'richText', localized: true },
    { name: 'results', type: 'richText', localized: true },
    {
      name: 'metrics',
      type: 'array',
      labels: { singular: 'Metric', plural: 'Result metrics' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'value', type: 'text', required: true, localized: true },
            { name: 'label', type: 'text', required: true, localized: true },
          ],
        },
      ],
    },
    { name: 'testimonial', type: 'relationship', relationTo: 'testimonials' },
    {
      name: 'featured',
      type: 'checkbox',
      admin: { position: 'sidebar', description: 'Show on the homepage carousel' },
    },
    { name: 'publishedAt', type: 'date', admin: { position: 'sidebar' } },
  ],
})

CaseStudies.access = { ...CaseStudies.access, read: publishedOrStaff }
