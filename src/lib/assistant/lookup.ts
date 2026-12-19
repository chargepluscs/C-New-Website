/**
 * The assistant's only source of facts: lookups over the CMS (Payload Local API, published content
 * only, read as the public). Nothing here is sent to the model up front. The model calls a tool,
 * and gets back just the few records that match, trimmed to short text:
 *
 * - searchSite: the top matches across products, services, case studies, insights and FAQs
 * - getDetails: one record in full (still clipped), when the visitor asks about it
 * - getPlans:   the support plans and what each includes
 * - getCompany: Charge+ itself: About and home page copy, clients, partners, team, testimonials
 *
 * Records marked "placeholder" (sample content waiting for real copy) are never returned, so the
 * bot can't quote made-up clients or numbers.
 */
import type { Where } from 'payload'

import type { Locale } from '@/i18n/routing'
import { getPayloadClient, rel } from '@/lib/cms'
import { routes } from '@/lib/routes'
import { normalizeSearch } from '@/lib/search/normalize'
import type {
  Brand,
  CaseStudy,
  Client,
  Faq,
  Industry,
  Page,
  Partner,
  Plan,
  PlanFeature,
  Post,
  Product,
  ProductCategory,
  Service,
  Team,
  Testimonial,
} from '@/payload-types'

import { blocksToPlain, clip, richTextToPlain } from './text'

export const RECORD_TYPES = ['product', 'service', 'case-study', 'insight', 'faq'] as const
export type RecordType = (typeof RECORD_TYPES)[number]

/** One searchable record. `text` is what the search matches; it never reaches the model. */
type Entry = {
  type: RecordType
  slug: string | null
  title: string
  summary: string
  url: string | null
  /** Extra short facts shown in results (condition, price, stock...). */
  facts: Record<string, string>
  text: string
  titleText: string
}

export type SearchHit = Omit<Entry, 'text' | 'titleText'>

const INDEX_TTL_MS = 5 * 60_000
const notPlaceholder: Where = { isPlaceholder: { not_equals: true } }

const localeUrl = (locale: string, path: string) => `/${locale}${path === '/' ? '' : path}`

async function find<T>(
  collection:
    | 'products'
    | 'services'
    | 'case-studies'
    | 'posts'
    | 'faqs'
    | 'plans'
    | 'plan-features'
    | 'pages'
    | 'clients'
    | 'partners'
    | 'team'
    | 'testimonials'
    | 'industries',
  locale: string,
  opts: { where?: Where; depth?: number; limit?: number } = {},
): Promise<T[]> {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection,
    locale: locale as Locale,
    fallbackLocale: 'en',
    overrideAccess: false,
    where: opts.where ? { and: [notPlaceholder, opts.where] } : notPlaceholder,
    depth: opts.depth ?? 0,
    limit: opts.limit ?? 0,
    pagination: false,
    joins: false as never,
  })
  return res.docs as T[]
}

function priceFact(egp: number | null | undefined, locale: string): string {
  if (!egp || egp <= 0) return 'ask Charge+ for a quote'
  return `${new Intl.NumberFormat(`${locale}-u-nu-latn`).format(egp)} EGP`
}

function productEntry(p: Product, locale: string): Entry {
  const category = rel<ProductCategory>(p.category)
  const brand = rel<Brand>(p.brand)?.name ?? ''
  const specs = (p.specs ?? [])
    .filter((s) => s.value)
    .map((s) => `${s.label ?? s.key ?? ''}: ${s.value}`)
  const facts: Record<string, string> = {
    condition: p.condition ?? 'new',
    price: priceFact(p.priceEgp, locale),
    inStock: p.inStock === false ? 'no' : 'yes',
  }
  if (category?.title) facts.category = category.title
  if (brand) facts.brand = brand
  return {
    type: 'product',
    slug: p.slug,
    title: p.title,
    summary: clip(p.summary, 220),
    url: localeUrl(locale, routes.product(p.slug)),
    facts,
    titleText: normalizeSearch(`${p.title} ${brand} ${p.sku ?? ''}`),
    text: normalizeSearch(
      [p.title, brand, p.sku, category?.title, category?.fullTitle, p.condition, p.summary, p.bestFor, ...specs].join(' '),
    ),
  }
}

/** Every searchable record for one locale, rebuilt at most every 5 minutes per server process. */
const indexes = new Map<string, { at: number; entries: Promise<Entry[]> }>()

export function buildIndex(locale: string, now = Date.now()): Promise<Entry[]> {
  const cached = indexes.get(locale)
  if (cached && now - cached.at < INDEX_TTL_MS) return cached.entries
  const entries = loadEntries(locale)
  indexes.set(locale, { at: now, entries })
  entries.catch(() => indexes.delete(locale))
  return entries
}

/** Tests: forget the cached indexes. */
export function clearIndexCache() {
  indexes.clear()
}

async function loadEntries(locale: string): Promise<Entry[]> {
  const [products, services, studies, posts, faqs] = await Promise.all([
    find<Product>('products', locale, { depth: 1 }),
    find<Service>('services', locale),
    find<CaseStudy>('case-studies', locale, { depth: 1 }),
    find<Post>('posts', locale, { limit: 200 }),
    find<Faq>('faqs', locale, { where: { topic: { not_equals: 'careers' } } }),
  ])
  const entries: Entry[] = products.map((p) => productEntry(p, locale))

  for (const s of services) {
    const points = (s.points ?? []).map((x) => x.text)
    entries.push({
      type: 'service',
      slug: s.slug,
      title: s.title,
      summary: clip(s.summary, 260),
      url: localeUrl(locale, routes.service(s.slug)),
      facts: {},
      titleText: normalizeSearch(s.title),
      text: normalizeSearch([s.title, s.summary, ...points, ...(s.included ?? []).map((i) => i.title)].join(' ')),
    })
  }
  for (const c of studies) {
    const industry = rel<Industry>(c.industry)?.title ?? ''
    const services = (c.services ?? []).map((x) => rel<Service>(x)?.title).filter(Boolean)
    entries.push({
      type: 'case-study',
      slug: c.slug,
      title: c.title,
      summary: clip(c.summary, 260),
      url: localeUrl(locale, routes.caseStudy(c.slug)),
      facts: { client: c.client, ...(industry ? { industry } : {}) },
      titleText: normalizeSearch(`${c.title} ${c.client}`),
      text: normalizeSearch([c.title, c.client, industry, c.summary, ...services].join(' ')),
    })
  }
  for (const p of posts) {
    entries.push({
      type: 'insight',
      slug: p.slug,
      title: p.title,
      summary: clip(p.excerpt, 240),
      url: localeUrl(locale, routes.insight(p.slug)),
      facts: {},
      titleText: normalizeSearch(p.title),
      text: normalizeSearch(`${p.title} ${p.excerpt}`),
    })
  }
  for (const f of faqs) {
    entries.push({
      type: 'faq',
      slug: null,
      title: f.question,
      summary: clip(f.answer, 500),
      url: null,
      facts: {},
      titleText: normalizeSearch(f.question),
      text: normalizeSearch(`${f.question} ${f.answer}`),
    })
  }
  return entries
}

/** Words too common to help ranking (EN + AR). */
const STOP = new Set(
  'a an and are can do does for from have how i in is it me my of on or the to we what with you your هل في من على عن ما ماذا كيف هو هي انا عندكم لدي لديكم و او مع'.split(
    ' ',
  ),
)

/**
 * Rank records by how many query words they contain (title hits count three times), best first.
 * Records matching none of the words are left out.
 */
export function rankEntries(entries: Entry[], query: string, opts: { type?: RecordType; limit?: number } = {}) {
  const words = normalizeSearch(query)
    .split(' ')
    .filter((w) => w && !STOP.has(w))
  if (!words.length) return []
  const scored: { e: Entry; score: number }[] = []
  for (const e of entries) {
    if (opts.type && e.type !== opts.type) continue
    let score = 0
    let matched = 0
    for (const w of words) {
      const inTitle = e.titleText.includes(w)
      if (inTitle || e.text.includes(w)) matched++
      score += inTitle ? 3 : e.text.includes(w) ? 1 : 0
    }
    if (matched) scored.push({ e, score: score + (matched === words.length ? 5 : 0) })
  }
  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, opts.limit ?? 5).map(({ e }) => toHit(e))
}

const toHit = ({ text: _t, titleText: _tt, ...hit }: Entry): SearchHit => hit

export async function searchSite(
  locale: string,
  query: string,
  type?: RecordType,
  limit = 5,
): Promise<{ results: SearchHit[]; note?: string }> {
  const results = rankEntries(await buildIndex(locale), query, { type, limit })
  return results.length
    ? { results }
    : { results, note: 'Nothing on the Charge+ website matches. Do not guess: offer WhatsApp or the free IT assessment.' }
}

/** One record in more detail (text still clipped), or null when it isn't on the site. */
export async function getDetails(
  locale: string,
  type: Exclude<RecordType, 'faq'>,
  slug: string,
): Promise<Record<string, unknown> | null> {
  const bySlug: Where = { slug: { equals: slug } }
  if (type === 'product') {
    const [p] = await find<Product>('products', locale, { where: bySlug, depth: 1, limit: 1 })
    if (!p) return null
    const base = productEntry(p, locale)
    return {
      ...toHit(base),
      bestFor: p.bestFor || undefined,
      specs: (p.specs ?? []).filter((s) => s.value).map((s) => `${s.label ?? s.key ?? ''}: ${s.value}`),
      description: clip(richTextToPlain(p.description), 1200),
    }
  }
  if (type === 'service') {
    const [s] = await find<Service>('services', locale, { where: bySlug, limit: 1 })
    if (!s) return null
    return {
      type,
      title: s.title,
      url: localeUrl(locale, routes.service(s.slug)),
      summary: s.summary,
      points: (s.points ?? []).map((x) => x.text),
      included: (s.included ?? []).map((i) => (i.body ? `${i.title}: ${clip(i.body, 200)}` : i.title)),
      details: clip(richTextToPlain(s.body), 1500),
    }
  }
  if (type === 'case-study') {
    const [c] = await find<CaseStudy>('case-studies', locale, { where: bySlug, depth: 1, limit: 1 })
    if (!c) return null
    return {
      type,
      title: c.title,
      client: c.client,
      industry: rel<Industry>(c.industry)?.title,
      url: localeUrl(locale, routes.caseStudy(c.slug)),
      summary: c.summary,
      challenge: clip(richTextToPlain(c.challenge), 600),
      solution: clip(richTextToPlain(c.solution), 600),
      results: clip(richTextToPlain(c.results), 600),
      metrics: (c.metrics ?? []).map((m) => `${m.value} ${m.label}`),
    }
  }
  const [p] = await find<Post>('posts', locale, { where: bySlug, limit: 1 })
  if (!p) return null
  return {
    type,
    title: p.title,
    url: localeUrl(locale, routes.insight(p.slug)),
    excerpt: p.excerpt,
    body: clip(richTextToPlain(p.body), 1800),
  }
}

/** The support plans with prices and what each includes. */
export async function getPlans(locale: string) {
  const [plans, features] = await Promise.all([
    find<Plan>('plans', locale),
    find<PlanFeature>('plan-features', locale, { depth: 0 }),
  ])
  const sorted = [...plans].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  return {
    url: localeUrl(locale, routes.plans),
    currency: 'EGP per month',
    plans: sorted.map((p) => ({
      name: p.name,
      audience: p.audience || undefined,
      description: p.description || undefined,
      priceFrom: p.priceFromEgp ? priceFact(p.priceFromEgp, locale) : 'ask Charge+ for a quote',
      priceNote: p.priceNote || undefined,
      tier: p.tagline || undefined,
      highlights: (p.highlights ?? []).map((h) => h.text),
      addsOverPreviousPlan: p.upgradeReasons?.length ? p.upgradeReasons.map((r) => r.text) : undefined,
      features: features
        .map((f) => {
          const v = f.values?.find((x) => (typeof x.plan === 'object' ? x.plan.id : x.plan) === p.id)
          if (!v || v.availability === 'excluded') return null
          return v.note ? `${f.label} (${v.note})` : f.label
        })
        .filter(Boolean),
    })),
  }
}

/**
 * Charge+ itself, for "who are you / who have you worked with" questions: the About and home page
 * copy, client and partner names, the team, testimonials, the industries served and the general
 * FAQs (hours, coverage, history). Each part is
 * clipped, so the whole result stays around 1,500 tokens at most.
 */
export async function getCompany(locale: string) {
  const [pages, clients, partners, team, testimonials, industries, faqs] = await Promise.all([
    find<Page>('pages', locale, { where: { slug: { in: ['about', 'home'] } } }),
    find<Client>('clients', locale, { limit: 60 }),
    find<Partner>('partners', locale, { limit: 40 }),
    find<Team>('team', locale, { limit: 20 }),
    find<Testimonial>('testimonials', locale, { limit: 6 }),
    find<Industry>('industries', locale, { limit: 20 }),
    find<Faq>('faqs', locale, { where: { topic: { equals: 'general' } }, limit: 15 }),
  ])
  const page = (slug: string) => pages.find((p) => p.slug === slug)
  const about = page('about')
  const home = page('home')
  const result = {
    about: about ? clip(blocksToPlain(about.layout), 2500) || undefined : undefined,
    aboutUrl: about ? localeUrl(locale, routes.about) : undefined,
    homePage: home ? clip(blocksToPlain(home.layout), 1200) || undefined : undefined,
    clients: clients.map((c) => c.name).filter(Boolean),
    partners: partners.map((p) => (p.kind === 'certification' ? `${p.name} (certification)` : p.name)),
    team: team.map((m) => `${m.name}, ${m.role}`),
    testimonials: testimonials.map((t) => `"${clip(t.quote, 300)}" (${[t.name, t.company].filter(Boolean).join(', ')})`),
    industries: industries.map((i) => i.title),
    // General FAQs: hours, coverage area, history and the like.
    faqs: faqs.map((f) => `${f.question} ${clip(f.answer, 400)}`),
  }
  const empty =
    !result.about &&
    !result.homePage &&
    ![result.clients, result.partners, result.team, result.testimonials, result.industries, result.faqs].some(
      (l) => l.length,
    )
  return empty
    ? { note: 'No information about the company is published on the website yet. Do not guess: offer WhatsApp.' }
    : result
}
