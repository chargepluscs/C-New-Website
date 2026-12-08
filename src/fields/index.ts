import { type Field, slugField } from 'payload'

import { iconNames } from '../components/icons/icon-names'

/**
 * Admin-only marker for seeded placeholder content. The seed sets it; editors untick it once
 * the real copy is in. Shown as a list column so nothing placeholder slips through to launch.
 */
export const placeholderField: Field = {
  name: 'isPlaceholder',
  type: 'checkbox',
  label: 'PLACEHOLDER content',
  defaultValue: false,
  admin: {
    position: 'sidebar',
    description: 'Ticked by the seed script. Replace the content, then untick before launch.',
  },
}

/** URL slug shared by both languages (/en/services/x and /ar/services/x). */
export const slug = (useAsSlug = 'title') => slugField({ useAsSlug, position: 'sidebar' })

/** Sort order within lists (lower first). */
export const orderField: Field = {
  name: 'order',
  type: 'number',
  defaultValue: 100,
  admin: { position: 'sidebar', description: 'Lower numbers are listed first.' },
}

export const iconField = (required = false, name = 'icon'): Field => ({
  name,
  type: 'select',
  required,
  options: iconNames.map((value) => ({ label: value, value })),
})

/** Internal path (without the language prefix) or a full https:// URL. */
export const hrefField = (name = 'href', required = false): Field => ({
  name,
  type: 'text',
  required,
  admin: {
    description: 'Internal path without the language, e.g. /plans or /services/network, or a full https:// URL.',
  },
  validate: (value: unknown) => {
    if (!value) return required ? 'Required' : true
    if (typeof value !== 'string') return 'Invalid link'
    return value.startsWith('/') || /^https?:\/\//.test(value) || value.startsWith('#')
      ? true
      : 'Start with / for a page on this site, or https:// for another site'
  },
})

/** Eyebrow + heading (bold lead + editorial accent) + intro, used by most blocks. */
export const sectionHeaderFields: Field[] = [
  {
    type: 'collapsible',
    label: 'Section heading',
    admin: {
      initCollapsed: true,
      description: 'Leave empty to use the default heading for this section.',
    },
    fields: [
      { name: 'eyebrow', type: 'text', localized: true },
      {
        type: 'row',
        fields: [
          {
            name: 'lead',
            type: 'text',
            localized: true,
            admin: { description: 'Bold part of the heading', width: '50%' },
          },
          {
            name: 'accent',
            type: 'text',
            localized: true,
            admin: { description: 'Serif-italic part (green)', width: '50%' },
          },
        ],
      },
      { name: 'lede', type: 'textarea', localized: true },
    ],
  },
]
