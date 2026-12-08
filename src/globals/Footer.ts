import type { GlobalConfig } from 'payload'

import { anyone, isStaff } from '../access'
import { hrefField } from '../fields'
import { revalidateGlobal } from '../hooks/revalidate'

export const Footer: GlobalConfig = {
  slug: 'footer',
  admin: { group: 'Settings' },
  access: { read: anyone, update: isStaff },
  hooks: { afterChange: [revalidateGlobal] },
  fields: [
    { name: 'tagline', type: 'textarea', localized: true },
    {
      name: 'columns',
      type: 'array',
      labels: { singular: 'Link column', plural: 'Link columns' },
      maxRows: 3,
      admin: {
        description:
          'Columns between "Services" (automatic) and "Contact" (from Site settings). Empty = defaults.',
      },
      fields: [
        { name: 'title', type: 'text', required: true, localized: true },
        {
          name: 'links',
          type: 'array',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'label', type: 'text', required: true, localized: true },
                hrefField('href', true),
              ],
            },
          ],
        },
      ],
    },
    {
      name: 'legalLinks',
      type: 'array',
      admin: { description: 'Bottom row, e.g. Privacy and Terms. Empty = defaults.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', type: 'text', required: true, localized: true },
            hrefField('href', true),
          ],
        },
      ],
    },
  ],
}
