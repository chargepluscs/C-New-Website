import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { redirectsPlugin } from '@payloadcms/plugin-redirects'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig, type Field } from 'payload'
import sharp from 'sharp'

import { crmEnabled } from './lib/crm/cp-manager'
import { crmSyncTask } from './lib/crm/task'
import { fileURLToPath } from 'url'

import { anyone, isStaff } from './access'
import { AssistantChats } from './collections/AssistantChats'
import { CaseStudies } from './collections/CaseStudies'
import { Clients } from './collections/Clients'
import { FAQs } from './collections/FAQs'
import { Guides } from './collections/Guides'
import { Industries } from './collections/Industries'
import { Jobs } from './collections/Jobs'
import { EmailVerifications } from './collections/EmailVerifications'
import { Leads } from './collections/Leads'
import { McpConnections } from './collections/McpConnections'
import { McpOauthGrants } from './collections/McpOauthGrants'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Partners } from './collections/Partners'
import { PlanFeatures } from './collections/PlanFeatures'
import { Plans } from './collections/Plans'
import { PostCategories } from './collections/PostCategories'
import { Posts } from './collections/Posts'
import { ProductCategories } from './collections/ProductCategories'
import { Brands } from './collections/Brands'
import { Videos } from './collections/Videos'
import { Products } from './collections/Products'
import { RateLimits } from './collections/RateLimits'
import { RecipientEmails } from './collections/RecipientEmails'
import { Services } from './collections/Services'
import { Software } from './collections/Software'
import { SoftwareCategories } from './collections/SoftwareCategories'
import { Team } from './collections/Team'
import { Testimonials } from './collections/Testimonials'
import { Users } from './collections/Users'
import { Footer } from './globals/Footer'
import { Header } from './globals/Header'
import { PromoPopup } from './globals/PromoPopup'
import { QuizConfig } from './globals/QuizConfig'
import { SiteSettings } from './globals/SiteSettings'
import { YouTubeCache } from './globals/YouTubeCache'
import { revalidateHooks } from './hooks/revalidate'
import { migrations } from './migrations'
import { chargePlusMcp } from './plugins/mcp'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

/** Public path of each collection with pages (used by the SEO preview and redirects). */
const publicPath: Record<string, string> = {
  pages: '',
  services: '/services',
  industries: '/industries',
  'case-studies': '/case-studies',
  products: '/products',
  software: '/software',
  posts: '/insights',
  guides: '/resources',
  jobs: '/careers',
}

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL || '',
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: ' — Charge+ CMS',
    },
  },
  collections: [
    Pages,
    Services,
    Industries,
    CaseStudies,
    Plans,
    PlanFeatures,
    Products,
    ProductCategories,
    Brands,
    Software,
    SoftwareCategories,
    Videos,
    Posts,
    PostCategories,
    Guides,
    Testimonials,
    Clients,
    Partners,
    Team,
    FAQs,
    Jobs,
    Media,
    Leads,
    AssistantChats,
    Users,
    RecipientEmails,
    RateLimits,
    EmailVerifications,
    McpConnections,
    McpOauthGrants,
  ],
  globals: [Header, Footer, SiteSettings, PromoPopup, QuizConfig, YouTubeCache],
  jobs: {
    tasks: [crmSyncTask],
    // Retries leads CP Manager missed (§12.2 Stage 12). Runs inside the long-lived Node server
    // (cPanel/Passenger); off when CP Manager isn't connected.
    autoRun: [{ cron: '*/10 * * * *', queue: 'crm', limit: 1 }],
    shouldAutoRun: () => crmEnabled() && process.env.NODE_ENV !== 'test',
    deleteJobOnComplete: true,
  },
  editor: lexicalEditor(),
  localization: {
    locales: [
      { code: 'en', label: 'English' },
      { code: 'ar', label: 'العربية', rtl: true },
    ],
    defaultLocale: 'en',
    fallback: true,
  },
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: sqliteAdapter({
    // A single SQLite file, e.g. file:/home/USER/chargeplus-data/staging.db (outside the app folder,
    // so a deploy never touches it). Locally: file:./data/chargeplus.db
    client: { url: process.env.DATABASE_URL || 'file:./data/chargeplus.db' },
    // WAL lets readers and the writer work at the same time, and busyTimeout makes a second
    // Passenger process wait for the write lock instead of failing.
    wal: true,
    busyTimeout: 5000,
    // Dev uses schema push; production applies committed migrations on startup
    // (the standalone server has no Payload CLI).
    push: process.env.NODE_ENV !== 'production',
    prodMigrations: migrations,
  }),
  sharp,
  plugins: [
    chargePlusMcp,
    seoPlugin({
      collections: Object.keys(publicPath).filter((c) => c !== 'guides' && c !== 'jobs'),
      uploadsCollection: 'media',
      tabbedUI: true,
      generateTitle: ({ doc }) => `${doc?.title ?? ''} | Charge+`,
      generateDescription: ({ doc }) => doc?.summary ?? doc?.excerpt ?? '',
      generateURL: ({ doc, collectionConfig, locale }) => {
        const base = process.env.NEXT_PUBLIC_SERVER_URL || ''
        const prefix = publicPath[collectionConfig?.slug ?? ''] ?? ''
        const slug = doc?.slug === 'home' ? '' : `/${doc?.slug ?? ''}`
        return `${base}/${locale ?? 'en'}${prefix}${slug}`
      },
    }),
    redirectsPlugin({
      collections: ['pages', 'services', 'industries', 'case-studies', 'products', 'software', 'posts'],
      overrides: {
        admin: { group: 'Settings' },
        access: { read: anyone, create: isStaff, update: isStaff, delete: isStaff },
        hooks: revalidateHooks,
        fields: ({ defaultFields }) =>
          defaultFields.map((f) =>
            'name' in f && f.name === 'from'
              ? ({
                  ...f,
                  admin: {
                    ...f.admin,
                    description:
                      'Old path including the language, e.g. /en/home or /ar/services/details/12',
                  },
                } as Field)
              : f,
          ),
      },
    }),
  ],
})
