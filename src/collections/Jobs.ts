import { contentCollection } from './_shared'

export const Jobs = contentCollection({
  slug: 'jobs',
  singular: 'Job',
  plural: 'Jobs',
  group: 'Company',
  columns: ['title', 'location', 'isOpen', 'isPlaceholder'],
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    {
      type: 'row',
      fields: [
        { name: 'department', type: 'text', localized: true },
        { name: 'location', type: 'text', required: true, localized: true },
        {
          name: 'employmentType',
          type: 'select',
          defaultValue: 'full-time',
          options: [
            { label: 'Full-time', value: 'full-time' },
            { label: 'Part-time', value: 'part-time' },
            { label: 'Contract', value: 'contract' },
            { label: 'Internship', value: 'internship' },
          ],
        },
      ],
    },
    { name: 'summary', type: 'textarea', required: true, localized: true },
    { name: 'description', type: 'richText', localized: true },
    {
      name: 'isOpen',
      type: 'checkbox',
      defaultValue: true,
      admin: { position: 'sidebar', description: 'Untick to hide the role' },
    },
    { name: 'publishedAt', type: 'date', admin: { position: 'sidebar' } },
  ],
})
