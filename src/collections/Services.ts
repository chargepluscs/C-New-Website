import { iconField } from '../fields'
import { contentCollection } from './_shared'
import { verifiedRecipientsOnly } from './RecipientEmails'

export const Services = contentCollection({
  slug: 'services',
  singular: 'Service',
  plural: 'Services',
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    {
      name: 'summary',
      type: 'textarea',
      required: true,
      localized: true,
      admin: { description: 'One or two sentences. Shown on cards and at the top of the page.' },
    },
    {
      type: 'row',
      fields: [
        iconField(true),
        {
          name: 'size',
          type: 'select',
          defaultValue: 'sm',
          options: [
            { label: 'Small (1×1)', value: 'sm' },
            { label: 'Wide (2×1)', value: 'wide' },
            { label: 'Large (2×2)', value: 'lg' },
          ],
          admin: { width: '33%', description: 'Tile size in the services grid' },
        },
        {
          name: 'featured',
          type: 'checkbox',
          admin: { width: '33%', description: 'Dark tile with bullet points' },
        },
      ],
    },
    {
      name: 'showSoftware',
      type: 'checkbox',
      label: 'Show the software catalogue',
      admin: {
        position: 'sidebar',
        description: 'Lists the Software items (by category) on this service page.',
      },
    },
    {
      name: 'points',
      type: 'array',
      labels: { singular: 'Point', plural: 'Key points' },
      admin: { description: 'Short bullets for the services grid (featured tiles) and the page.' },
      fields: [{ name: 'text', type: 'text', required: true, localized: true }],
    },
    { name: 'body', type: 'richText', localized: true },
    {
      name: 'requestRecipients',
      type: 'relationship',
      relationTo: 'recipient-emails',
      hasMany: true,
      filterOptions: verifiedRecipientsOnly,
      label: 'Request email',
      admin: {
        position: 'sidebar',
        description:
          '"Request this service" emails for this service go here (verified addresses only). Empty: the default in Site settings → Form recipients.',
      },
    },
    {
      name: 'requests',
      type: 'join',
      collection: 'leads',
      on: 'service',
      label: 'Service requests',
      admin: {
        defaultColumns: ['name', 'company', 'email', 'status', 'createdAt'],
        description: 'Leads from the "Request this service" form on this page.',
      },
    },
    {
      name: 'included',
      type: 'array',
      labels: { singular: 'Item', plural: "What's included" },
      fields: [
        { name: 'title', type: 'text', required: true, localized: true },
        { name: 'body', type: 'textarea', localized: true },
      ],
    },
  ],
})
