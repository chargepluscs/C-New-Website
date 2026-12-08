import { contentCollection } from './_shared'

export const Clients = contentCollection({
  slug: 'clients',
  singular: 'Client',
  plural: 'Clients (logos)',
  group: 'Proof',
  useAsTitle: 'name',
  fields: [
    { name: 'name', type: 'text', required: true, localized: true },
    { name: 'logo', type: 'upload', relationTo: 'media', required: true },
    { name: 'website', type: 'text' },
    {
      name: 'showInMarquee',
      type: 'checkbox',
      defaultValue: true,
      admin: { description: 'Show in the logo strip (needs the client’s permission)' },
    },
  ],
})
