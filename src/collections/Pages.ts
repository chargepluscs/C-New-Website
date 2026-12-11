import { publishedOrStaff } from '../access'
import { pageBlocks } from '../blocks'
import { contentCollection } from './_shared'

/**
 * Block-built pages: the homepage (slug "home"), About, Contact, Careers, Privacy, Terms and
 * any landing page staff create (served at /{locale}/{slug}).
 */
export const Pages = contentCollection({
  slug: 'pages',
  singular: 'Page',
  plural: 'Pages',
  withOrder: false,
  columns: ['title', 'slug', '_status', 'updatedAt', 'isPlaceholder'],
  extra: {
    versions: { drafts: true, maxPerDoc: 20 },
  },
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    {
      name: 'layout',
      type: 'blocks',
      blocks: pageBlocks,
      // "Industries" is retired (industry pages were removed); kept registered so old data reads.
      filterOptions: () => pageBlocks.map((b) => b.slug).filter((s) => s !== 'industries'),
      required: true,
      admin: { initCollapsed: true },
    },
  ],
})

Pages.access = { ...Pages.access, read: publishedOrStaff }
