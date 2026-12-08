import { iconField } from '../fields'
import { contentCollection } from './_shared'

/** Downloadable guides. The email gate itself is Phase 3; `gated` records the intent. */
export const Guides = contentCollection({
  slug: 'guides',
  singular: 'Guide',
  plural: 'Guides',
  group: 'Insights',
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    { name: 'summary', type: 'textarea', required: true, localized: true },
    iconField(),
    {
      name: 'file',
      type: 'upload',
      relationTo: 'media',
      localized: true,
      admin: { description: 'PDF for this language' },
    },
    { name: 'coverImage', type: 'upload', relationTo: 'media' },
    {
      name: 'gated',
      type: 'checkbox',
      defaultValue: true,
      admin: { description: 'Ask for an email before the download (Phase 3)' },
    },
  ],
})
