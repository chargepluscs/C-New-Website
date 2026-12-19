import type { MetadataRoute } from 'next'

import { routing } from '@/i18n/routing'
import { getPayloadClient } from '@/lib/cms'
import { routes } from '@/lib/routes'
import { absoluteUrl } from '@/lib/site'

/**
 * /sitemap.xml — every public page in English and Arabic, each entry listing its other-language
 * twin (hreflang). Read from the CMS per request (cheap queries), so it never needs a rebuild
 * and the build never touches a database. PLACEHOLDER content is left out (it's noindex too).
 */
export const dynamic = 'force-dynamic'

type Doc = { slug: string; updatedAt: string; isPlaceholder?: boolean | null }

/** Collection → URL prefix (matches src/lib/routes.ts). */
const collections = {
  pages: '',
  services: routes.services,
  'case-studies': routes.caseStudies,
  products: routes.products,
  software: routes.software,
  'product-categories': routes.productCategory(''),
  posts: routes.insights,
} as const

/** Listing pages that are code, not CMS documents. */
const staticPaths: { path: string; priority: number; changeFrequency: 'daily' | 'weekly' | 'monthly' }[] = [
  { path: '', priority: 1, changeFrequency: 'weekly' },
  { path: routes.services, priority: 0.9, changeFrequency: 'monthly' },
  { path: routes.plans, priority: 0.9, changeFrequency: 'monthly' },
  { path: routes.caseStudies, priority: 0.8, changeFrequency: 'weekly' },
  { path: routes.products, priority: 0.7, changeFrequency: 'weekly' },
  { path: routes.software, priority: 0.7, changeFrequency: 'monthly' },
  { path: routes.insights, priority: 0.7, changeFrequency: 'daily' },
  { path: routes.assessment, priority: 0.9, changeFrequency: 'monthly' },
  { path: routes.healthCheck, priority: 0.8, changeFrequency: 'monthly' },
]

const entry = (
  path: string,
  extra: Omit<MetadataRoute.Sitemap[number], 'url' | 'alternates'>,
): MetadataRoute.Sitemap =>
  routing.locales.map((locale) => ({
    url: absoluteUrl(`/${locale}${path}`),
    alternates: {
      languages: {
        ...Object.fromEntries(routing.locales.map((l) => [l, absoluteUrl(`/${l}${path}`)])),
        'x-default': absoluteUrl(`/${routing.defaultLocale}${path}`),
      },
    },
    ...extra,
  }))

async function cmsDocs(): Promise<{ path: string; updatedAt: string; collection: string }[]> {
  const payload = await getPayloadClient()
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
  // Careers is hidden (404) unless switched on in SiteSettings.
  const hidden = new Set(settings.showCareers ? [] : ['careers'])
  const results = await Promise.all(
    Object.entries(collections).map(async ([collection, prefix]) => {
      const res = await payload.find({
        collection: collection as keyof typeof collections,
        locale: routing.defaultLocale,
        overrideAccess: false, // published only
        pagination: false,
        limit: 1000,
        depth: 0,
        select: { slug: true, updatedAt: true, isPlaceholder: true },
      })
      return (res.docs as unknown as Doc[])
        .filter(
          (d) =>
            d.slug &&
            !d.isPlaceholder &&
            !(collection === 'pages' && (d.slug === 'home' || hidden.has(d.slug))),
        )
        .map((d) => ({ path: `${prefix.replace(/\/$/, '')}/${d.slug}`, updatedAt: d.updatedAt, collection }))
    }),
  )
  return results.flat()
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let videos = false
  try {
    const payload = await getPayloadClient()
    videos = (await payload.findGlobal({ slug: 'site-settings', depth: 0 })).youtube?.enabled === true
  } catch {
    // Database unavailable: leave /videos out.
  }
  const fixed = [
    ...staticPaths,
    ...(videos ? [{ path: routes.videos, priority: 0.5, changeFrequency: 'weekly' as const }] : []),
  ].flatMap(({ path, ...rest }) => entry(path, rest))
  let docs: Awaited<ReturnType<typeof cmsDocs>> = []
  try {
    docs = await cmsDocs()
  } catch {
    // Database unavailable: serve the fixed pages rather than an error.
  }
  return [
    ...fixed,
    ...docs.flatMap((d) =>
      entry(d.path, {
        lastModified: d.updatedAt,
        changeFrequency: 'monthly',
        priority: d.collection === 'services' ? 0.8 : d.collection === 'pages' ? 0.5 : 0.6,
      }),
    ),
  ]
}
