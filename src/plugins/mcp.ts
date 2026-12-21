import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { convertMarkdownToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import type { Access, CollectionSlug, Field, GlobalSlug } from 'payload'
import { z } from 'zod/v3'

/**
 * Lets the data-entry team add and edit site content by talking to Claude (MCP at /api/mcp).
 *
 * Each person makes an API key for themselves in the admin (MCP → API Keys). The key acts as that
 * user, so the normal access rules apply: an editor can do through Claude exactly what they can do
 * in the admin panel, and nothing more. Delete is off everywhere; users, leads, site settings and
 * other internal collections aren't exposed at all. See docs/MCP_DATA_ENTRY.md.
 */

type ToolParameters = NonNullable<
  NonNullable<NonNullable<Parameters<typeof mcpPlugin>[0]['mcp']>['tools']>[number]
>['parameters']

const edit = { find: true, create: true, update: true, delete: false }

const collections: Partial<Record<CollectionSlug, { description: string; enabled: typeof edit }>> = {
  pages: { description: 'Website pages (home, about, contact…). Has drafts.', enabled: edit },
  services: { description: 'Services Charge+ offers (managed IT, cybersecurity, …).', enabled: edit },
  industries: { description: 'Industries; shown as a badge on case studies.', enabled: edit },
  'case-studies': { description: 'Client case studies. Has drafts.', enabled: edit },
  plans: { description: 'Support plans (Core+, Advance+, Prime+) and prices.', enabled: edit },
  'plan-features': { description: 'Rows of the plan comparison table.', enabled: edit },
  products: { description: 'Product catalogue (hardware, licences): price, stock, specs.', enabled: edit },
  'product-categories': { description: 'Product categories.', enabled: edit },
  brands: { description: 'Product brands.', enabled: edit },
  software: { description: 'Software solutions Charge+ sells or builds.', enabled: edit },
  'software-categories': { description: 'Software categories.', enabled: edit },
  videos: { description: 'YouTube videos shown on the site.', enabled: edit },
  posts: { description: 'Insights / blog articles. Has drafts.', enabled: edit },
  'post-categories': { description: 'Insight categories.', enabled: edit },
  guides: { description: 'Downloadable guides.', enabled: edit },
  testimonials: { description: 'Client quotes.', enabled: edit },
  clients: { description: 'Client logos and names.', enabled: edit },
  partners: { description: 'Technology partners and vendors.', enabled: edit },
  team: { description: 'Team members.', enabled: edit },
  faqs: { description: 'Frequently asked questions.', enabled: edit },
  jobs: { description: 'Careers / job openings.', enabled: edit },
  redirects: { description: 'Old URL → new URL redirects.', enabled: edit },
  // Files can't be uploaded over MCP; Claude can only find images and fix their alt text.
  media: {
    description: 'Uploaded images and files. Find them or edit alt text; uploads go through the admin.',
    enabled: { find: true, update: true, create: false, delete: false },
  },
}

const globals: Partial<Record<GlobalSlug, { description: string; enabled: { find: boolean; update: boolean } }>> = {
  header: { description: 'Top navigation menu.', enabled: { find: true, update: true } },
  footer: { description: 'Footer links and text.', enabled: { find: true, update: true } },
  'quiz-config': { description: 'IT health-check quiz questions and scoring.', enabled: { find: true, update: true } },
}

/** Rich-text fields the setRichText tool may write (collection → field names). */
const richTextFields: Record<string, string[]> = {
  services: ['body'],
  'case-studies': ['challenge', 'solution', 'results'],
  products: ['description'],
  software: ['body'],
  posts: ['body'],
  jobs: ['description'],
}

const instructions = `This is the Charge+ website CMS (chargepluscs.com), an IT managed-services company in Egypt.

Rules for editing:
- The site is bilingual. Every text field marked localized has an English ("en") and an Arabic ("ar") version. When you create or change text, write both: first save with locale "en", then update the same document with locale "ar". Arabic must be natural Modern Standard Arabic, keeping brand names (Charge+, Core+, Advance+, Prime+, DPRS) in Latin letters.
- New documents need a slug: short, lowercase, hyphenated English words taken from the English title (e.g. "managed-it-support"), even for Arabic-only requests.
- Before creating anything, search with find to make sure it does not already exist (match by slug or title). Prefer updating over creating duplicates.
- Pages, case studies and posts have drafts. Save new ones with draft: true unless the user clearly says to publish.
- Never invent prices, client names, statistics or certifications. If the user did not give a value, leave the field empty and say so.
- Rich-text fields (body, description, challenge, solution, results) must be written with the setRichText tool, in Markdown, not as raw JSON.
- Images cannot be uploaded here. Ask the user to upload them in the admin (Media), then link them by ID.
- Delete is not available. To hide something, tell the user to unpublish or delete it in the admin.
- After each change, tell the user exactly what you changed (collection, title, fields, languages).`

export const chargePlusMcp = mcpPlugin({
  collections,
  globals,
  mcp: {
    serverOptions: {
      serverInfo: { name: 'Charge+ Website CMS', version: '1.0.0' },
      instructions,
    },
    tools: [
      {
        name: 'setRichText',
        description:
          'Write a rich-text field (body, description, challenge, solution, results) from Markdown. ' +
          `Allowed: ${Object.entries(richTextFields)
            .map(([c, f]) => `${c}.${f.join('/')}`)
            .join(', ')}. Call once per language.`,
        // zod/v3 at runtime; cast because the plugin types against its own nested copy of zod.
        parameters: {
          collection: z.enum(Object.keys(richTextFields) as [string, ...string[]]),
          id: z.union([z.string(), z.number()]).describe('Document ID'),
          field: z.string().describe('Rich-text field name'),
          locale: z.enum(['en', 'ar']),
          markdown: z.string().describe('Content in Markdown: headings, lists, bold, links'),
          draft: z.boolean().optional().describe('Save as draft (collections with drafts only)'),
        } as unknown as ToolParameters,
        handler: async (args, req) => {
          const { collection, id, field, locale, markdown, draft } = args as {
            collection: string
            id: string | number
            field: string
            locale: 'en' | 'ar'
            markdown: string
            draft?: boolean
          }
          const text = (t: string) => ({ content: [{ type: 'text' as const, text: t }] })
          if (!richTextFields[collection]?.includes(field)) {
            return text(`❌ ${collection}.${field} is not a rich-text field this tool can write.`)
          }
          try {
            const editorConfig = await editorConfigFactory.default({ config: req.payload.config })
            const value = convertMarkdownToLexical({ editorConfig, markdown })
            const doc = await req.payload.update({
              collection: collection as CollectionSlug,
              id,
              locale,
              data: { [field]: value },
              ...(draft !== undefined && { draft }),
              // Act as the key's user: their normal access rules apply.
              overrideAccess: false,
              req,
              depth: 0,
            })
            const title = (doc as { title?: string; name?: string }).title ?? (doc as { name?: string }).name
            return text(`✅ Updated ${collection} "${title ?? id}" → ${field} (${locale}).`)
          } catch (error) {
            return text(`❌ ${error instanceof Error ? error.message : 'Unknown error'}`)
          }
        },
      },
    ],
  },
  // Each key belongs to the person who made it. Admins can see and revoke everyone's keys.
  overrideApiKeyCollection: (collection) => ({
    ...collection,
    admin: { ...collection.admin, group: 'Admin' },
    access: { ...collection.access, read: adminOrOwnKeys, delete: adminOrOwnKeys },
    // New keys start with every permission ticked: the person's role already limits what they can
    // do, so 75 boxes to tick by hand would only cause mistakes. Untick to narrow a key.
    fields: tickAll(collection.fields),
  }),
})

const adminOrOwnKeys: Access = ({ req }) => {
  if (!req.user) return false
  if ((req.user as { roles?: string[] }).roles?.includes('admin')) return true
  return { user: { equals: req.user.id } }
}

function tickAll(fields: Field[]): Field[] {
  return fields.map((f) => {
    if (f.type === 'checkbox') return { ...f, defaultValue: true }
    if (f.type === 'collapsible' || f.type === 'group' || f.type === 'row') {
      return { ...f, fields: tickAll(f.fields) } as Field
    }
    return f
  })
}
