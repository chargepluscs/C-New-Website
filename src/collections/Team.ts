import { contentCollection } from './_shared'

export const Team = contentCollection({
  slug: 'team',
  singular: 'Team member',
  plural: 'Team',
  group: 'Company',
  useAsTitle: 'name',
  fields: [
    { name: 'name', type: 'text', required: true, localized: true },
    { name: 'role', type: 'text', required: true, localized: true },
    { name: 'bio', type: 'textarea', localized: true },
    { name: 'photo', type: 'upload', relationTo: 'media' },
    { name: 'linkedin', type: 'text' },
  ],
})
