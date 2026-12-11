import type { GlobalConfig } from 'payload'

import { anyone, isStaff } from '../access'
import { hrefField } from '../fields'
import { revalidateGlobal } from '../hooks/revalidate'

export const Header: GlobalConfig = {
  slug: 'header',
  label: 'Header (menu)',
  admin: { group: 'Settings' },
  access: { read: anyone, update: isStaff },
  hooks: { afterChange: [revalidateGlobal] },
  fields: [
    {
      name: 'navItems',
      type: 'array',
      labels: { singular: 'Menu item', plural: 'Menu items' },
      admin: {
        description: 'Empty = default menu. "Services list" lists the service pages; "Product categories" lists the main product categories shown on the site.',
      },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', type: 'text', required: true, localized: true },
            hrefField('href', true),
            {
              name: 'submenu',
              type: 'select',
              defaultValue: 'none',
              options: [
                { label: 'None', value: 'none' },
                { label: 'Services list', value: 'services' },
                { label: 'Product categories', value: 'products' },
                // Retired: industry pages were removed. Kept only because it is a DB enum value
                // (removing it needs a migration); the menu shows it as a plain link.
                { label: 'Industries list (retired, shows as a plain link)', value: 'industries' },
              ],
            },
          ],
        },
        {
          name: 'allLabel',
          type: 'text',
          localized: true,
          admin: {
            description: 'Last submenu link, e.g. "All services"',
            condition: (_, sibling) => sibling?.submenu && sibling.submenu !== 'none',
          },
        },
      ],
    },
    {
      name: 'cta',
      type: 'group',
      label: 'Header button',
      fields: [
        {
          type: 'row',
          fields: [{ name: 'label', type: 'text', localized: true }, hrefField('href')],
        },
      ],
    },
    {
      name: 'showClientPortal',
      type: 'checkbox',
      defaultValue: true,
      label: 'Show the client portal link (URL in Site settings)',
    },
  ],
}
