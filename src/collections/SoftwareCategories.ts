import { iconField } from '../fields'
import { contentCollection } from './_shared'

/**
 * Groups on the Software Integrated Solutions catalogue (Websites, Applications, CRM & ERP,
 * Custom solutions). Shown in this order, each with its own cards; an empty category is hidden.
 */
export const SoftwareCategories = contentCollection({
  slug: 'software-categories',
  singular: 'Software category',
  plural: 'Software categories',
  group: 'Software',
  columns: ['title', 'items', 'order'],
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    {
      name: 'description',
      type: 'textarea',
      localized: true,
      admin: { description: 'One sentence under the category heading.' },
    },
    iconField(),
    {
      name: 'items',
      type: 'join',
      collection: 'software',
      on: 'category',
      label: 'Software in this category',
      admin: {
        defaultColumns: ['title', 'order'],
        components: { Cell: '@/components/admin/join-count-cell#JoinCountCell' },
      },
    },
  ],
})
