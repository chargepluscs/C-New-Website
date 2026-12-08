import { contentCollection } from './_shared'

export const Partners = contentCollection({
  slug: 'partners',
  singular: 'Partner',
  plural: 'Partners & certifications',
  group: 'Proof',
  useAsTitle: 'name',
  fields: [
    { name: 'name', type: 'text', required: true, localized: true },
    {
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Official badge. Without one, the name is shown as text.' },
    },
    {
      name: 'kind',
      type: 'select',
      defaultValue: 'partner',
      options: [
        { label: 'Vendor partner', value: 'partner' },
        { label: 'Certification', value: 'certification' },
      ],
    },
    { name: 'website', type: 'text' },
  ],
})
