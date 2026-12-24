import type { GlobalConfig, TextField } from 'payload'

import { anyone, isStaff } from '../access'
import { hrefField } from '../fields'
import { revalidateGlobal } from '../hooks/revalidate'

const urlField = hrefField('url') as TextField

/** Links can stay empty while the popup is off, so a promotion can be prepared in steps. */
const needsLink = (data: unknown, type: 'reference' | 'custom') => {
  const d = data as { enabled?: boolean; linkType?: string } | undefined
  return Boolean(d?.enabled) && d?.linkType === type
}

/**
 * Promotion window shown when a visitor opens the website (src/components/layout/promo-popup.tsx).
 * One promotion at a time: tick "Show" to put it on the site, untick to take it off.
 */
export const PromoPopup: GlobalConfig = {
  slug: 'promo-popup',
  label: 'Promotion popup',
  admin: {
    group: 'Settings',
    description:
      'A promotion window that opens when someone visits the website, once per visit. Saving a change shows it again to everyone. Fill in English and Arabic (language switch, top right).',
  },
  access: { read: anyone, update: isStaff },
  hooks: { afterChange: [revalidateGlobal] },
  fields: [
    {
      name: 'enabled',
      type: 'checkbox',
      defaultValue: false,
      label: 'Show the popup on the website',
      admin: { description: 'Untick to remove it. The text and image stay here for next time.' },
    },
    {
      name: 'design',
      type: 'select',
      defaultValue: 'standard',
      options: [
        { label: 'Standard', value: 'standard' },
        { label: 'New Year (animated)', value: 'new-year' },
      ],
      admin: {
        description:
          'New Year shows fireworks and the year rolling over in place of the image. Switch back to Standard after the season.',
      },
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      filterOptions: { mimeType: { contains: 'image' } },
      admin: { description: 'Optional. A wide picture works best, about 1200 × 675.' },
    },
    {
      name: 'badge',
      type: 'text',
      localized: true,
      admin: { description: 'Optional small label above the title, e.g. "Limited offer".' },
    },
    {
      name: 'title',
      type: 'text',
      localized: true,
      validate: (value: unknown, { data }: { data: unknown }) =>
        !(data as { enabled?: boolean })?.enabled || (typeof value === 'string' && value.trim())
          ? true
          : 'Write a title in this language before showing the popup',
    },
    { name: 'text', type: 'textarea', localized: true },
    {
      name: 'linkType',
      type: 'radio',
      label: 'Button opens',
      defaultValue: 'reference',
      options: [
        { label: 'A product, service or page', value: 'reference' },
        { label: 'Another link', value: 'custom' },
        { label: 'No button', value: 'none' },
      ],
    },
    {
      name: 'reference',
      type: 'relationship',
      label: 'Product, service or page',
      relationTo: ['products', 'product-categories', 'services', 'software', 'pages', 'posts'],
      admin: { condition: (data) => data?.linkType === 'reference' },
      validate: (value: unknown, { data }: { data: unknown }) =>
        value || !needsLink(data, 'reference') ? true : 'Choose where the button goes',
    },
    {
      ...urlField,
      admin: { ...urlField.admin, condition: (data) => data?.linkType === 'custom' },
      validate: (value: unknown, options: { data: unknown }) =>
        value || !needsLink(options.data, 'custom')
          ? urlField.validate!(value as never, options as never)
          : 'Write where the button goes',
    } as TextField,
    {
      name: 'buttonLabel',
      type: 'text',
      localized: true,
      admin: {
        description: 'Empty = "Learn more".',
        condition: (data) => data?.linkType !== 'none',
      },
    },
  ],
}
