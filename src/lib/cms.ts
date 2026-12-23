/**
 * Server-side CMS reads (Payload Local API). Every query runs with `overrideAccess: false`, so
 * the public sees exactly what the collection access rules allow (e.g. published pages only).
 * `cache()` dedupes identical reads within one render (layout + page + sections).
 *
 * Pages are ISR: rendered on first request, cached, purged by the Payload change hooks
 * (src/hooks/revalidate.ts) and re-rendered at least every `REVALIDATE_SECONDS`.
 */
import config from '@payload-config'
import { getPayload, type Where } from 'payload'
import { cache } from 'react'

import type { Locale } from '@/i18n/routing'
import type {
  CaseStudy,
  Client,
  Faq,
  Footer,
  Guide,
  Header,
  Industry,
  Job,
  Media,
  Page,
  Partner,
  Plan,
  PlanFeature,
  Post,
  Product,
  ProductCategory,
  PromoPopup,
  Redirect,
  Service,
  SiteSetting,
  Software,
  SoftwareCategory,
  Team,
  Testimonial,
  Video,
} from '@/payload-types'

/** Time-based backstop for the on-demand purge (seconds). */
export const REVALIDATE_SECONDS = 300

export const getPayloadClient = cache(() => getPayload({ config }))

type L = Locale | string

const base = (locale: L) =>
  ({ locale: locale as Locale, fallbackLocale: 'en' as const, overrideAccess: false }) as const

async function findAll<T>(
  collection: Parameters<Awaited<ReturnType<typeof getPayloadClient>>['find']>[0]['collection'],
  locale: L,
  opts: { where?: Where; sort?: string; limit?: number; depth?: number } = {},
): Promise<T[]> {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection,
    ...base(locale),
    where: opts.where,
    sort: opts.sort ?? 'order',
    limit: opts.limit ?? 200,
    depth: opts.depth ?? 1,
    pagination: false,
    // Join fields (e.g. a service's requests) are admin-only data: never load them for pages.
    joins: false as never, // typed per collection; false is valid for all
  })
  return res.docs as T[]
}

async function findBySlug<T>(
  collection: Parameters<typeof findAll>[0],
  slug: string,
  locale: L,
  depth = 2,
): Promise<T | null> {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection,
    ...base(locale),
    where: { slug: { equals: slug } },
    limit: 1,
    depth,
    pagination: false,
    joins: false as never, // typed per collection; false is valid for all
  })
  return (res.docs[0] as T) ?? null
}

/* ------------------------------------------------------------------ Pages */

export const getPage = cache((slug: string, locale: L) =>
  findBySlug<Page>('pages', slug, locale, 2),
)

/* ------------------------------------------------------------------ Services & industries */

export const getServices = cache((locale: L) => findAll<Service>('services', locale, { depth: 0 }))
export const getService = cache((slug: string, locale: L) =>
  findBySlug<Service>('services', slug, locale),
)

export const getIndustries = cache((locale: L) => findAll<Industry>('industries', locale))
export const getIndustry = cache((slug: string, locale: L) =>
  findBySlug<Industry>('industries', slug, locale),
)

/* ------------------------------------------------------------------ Case studies */

export const getCaseStudies = cache((locale: L) =>
  findAll<CaseStudy>('case-studies', locale, { depth: 1 }),
)
export const getCaseStudy = cache((slug: string, locale: L) =>
  findBySlug<CaseStudy>('case-studies', slug, locale),
)

/* ------------------------------------------------------------------ Plans */

export const getPlans = cache((locale: L) => findAll<Plan>('plans', locale, { depth: 0 }))
export const getPlanFeatures = cache((locale: L) =>
  findAll<PlanFeature>('plan-features', locale, { depth: 0 }),
)

/* ------------------------------------------------------------------ Products */

export const getProductCategories = cache((locale: L) =>
  findAll<ProductCategory>('product-categories', locale, { depth: 0 }),
)
export const getProductCategory = cache((slug: string, locale: L) =>
  findBySlug<ProductCategory>('product-categories', slug, locale, 1),
)
/**
 * Every product (no cap): the list page filters in the browser. Past ~300 products, move search
 * and filters to Payload queries with pagination (§8.1 F).
 */
export const getProducts = cache((locale: L) => findAll<Product>('products', locale, { limit: 0 }))
export const getProduct = cache((slug: string, locale: L) =>
  findBySlug<Product>('products', slug, locale),
)

/* ------------------------------------------------------------------ Software */

export const getSoftwareCategories = cache((locale: L) =>
  findAll<SoftwareCategory>('software-categories', locale, { depth: 0 }),
)
/** Every software item with its logo, client (and client logo) loaded. */
export const getSoftwareItems = cache((locale: L) =>
  findAll<Software>('software', locale, { depth: 2, limit: 0 }),
)
export const getSoftware = cache((slug: string, locale: L) =>
  findBySlug<Software>('software', slug, locale, 2),
)

/* ------------------------------------------------------------------ Videos */

/** Hand-picked videos (pinned first), with their linked pages as IDs. */
export const getVideos = cache((locale: L) =>
  findAll<Video>('videos', locale, { depth: 0, sort: 'order', limit: 0 }),
)

/* ------------------------------------------------------------------ Insights & guides */

export const getPosts = cache((locale: L, limit = 100) =>
  findAll<Post>('posts', locale, { sort: '-publishedAt', limit }),
)
export const getPost = cache((slug: string, locale: L) => findBySlug<Post>('posts', slug, locale))
export const getGuides = cache((locale: L) => findAll<Guide>('guides', locale))

/* ------------------------------------------------------------------ Proof & company */

export const getTestimonials = cache((locale: L) =>
  findAll<Testimonial>('testimonials', locale),
)
export const getClients = cache((locale: L) =>
  findAll<Client>('clients', locale, { where: { showInMarquee: { equals: true } } }),
)
export const getPartners = cache((locale: L) => findAll<Partner>('partners', locale))
export const getTeam = cache((locale: L) => findAll<Team>('team', locale))
export const getJobs = cache((locale: L) =>
  findAll<Job>('jobs', locale, { where: { isOpen: { equals: true } }, depth: 0 }),
)
export const getFaqs = cache((locale: L, topic?: string, serviceId?: number) => {
  const or: Where[] = []
  if (topic) or.push({ topic: { equals: topic } })
  if (serviceId) or.push({ services: { contains: serviceId } })
  return findAll<Faq>('faqs', locale, { where: or.length ? { or } : undefined, depth: 0 })
})

/* ------------------------------------------------------------------ Globals */

const getGlobal = async <T>(slug: 'header' | 'footer' | 'site-settings' | 'promo-popup', locale: L) => {
  const payload = await getPayloadClient()
  return (await payload.findGlobal({ slug, ...base(locale), depth: 1 })) as T
}

export const getHeader = cache((locale: L) => getGlobal<Header>('header', locale))
export const getFooter = cache((locale: L) => getGlobal<Footer>('footer', locale))
export const getSiteSettingsDoc = cache((locale: L) =>
  getGlobal<SiteSetting>('site-settings', locale),
)
export const getPromoPopup = cache((locale: L) => getGlobal<PromoPopup>('promo-popup', locale))

/* ------------------------------------------------------------------ Redirects */

const collectionPath: Record<string, string> = {
  pages: '',
  services: '/services',
  'case-studies': '/case-studies',
  products: '/products',
  software: '/software',
  posts: '/insights',
}

/** Target of a CMS redirect for this exact path (e.g. /en/home), or null. */
export const findRedirect = cache(async (path: string): Promise<string | null> => {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'redirects',
    where: { from: { in: [path, path.replace(/\/$/, ''), `${path.replace(/\/$/, '')}/`] } },
    limit: 1,
    depth: 1,
    overrideAccess: false,
  })
  const r = res.docs[0] as Redirect | undefined
  if (!r?.to) return null
  if (r.to.type === 'custom') return r.to.url || null
  const ref = r.to.reference
  if (!ref || typeof ref.value !== 'object' || !ref.value) return null
  const locale = path.split('/')[1] || 'en'
  const slug = (ref.value as { slug?: string }).slug
  // Industries have no pages: send to the case studies filtered by that industry.
  if (ref.relationTo === 'industries') return `/${locale}/case-studies?industry=${slug}`
  const prefix = collectionPath[ref.relationTo] ?? ''
  return slug === 'home' && ref.relationTo === 'pages'
    ? `/${locale}`
    : `/${locale}${prefix}/${slug}`
})

/* ------------------------------------------------------------------ Helpers */

/** Populated relation or null (ids mean "not populated" at the requested depth). */
export function rel<T extends object>(value: number | T | null | undefined): T | null {
  return value && typeof value === 'object' ? value : null
}

export function rels<T extends object>(values: (number | T)[] | null | undefined): T[] {
  return (values ?? []).filter((v): v is T => typeof v === 'object' && v !== null)
}

/** Relative media URL (works with next/image `localPatterns`), optionally a resized variant. */
export function mediaUrl(
  media: number | Media | null | undefined,
  size?: 'thumbnail' | 'card' | 'hero',
): string | null {
  const m = rel(media)
  if (!m) return null
  const url = (size && m.sizes?.[size]?.url) || m.url
  if (!url) return null
  return url.replace(/^https?:\/\/[^/]+/, '')
}
