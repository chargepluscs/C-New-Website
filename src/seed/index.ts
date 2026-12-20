/**
 * LOCAL-ONLY seed: loads PLACEHOLDER content (English + Arabic) so every page renders.
 *
 *   npm run seed
 *
 * - Refuses to run against anything but a local database, or with NODE_ENV=production.
 * - Re-runnable: deletes documents marked "PLACEHOLDER content" (isPlaceholder) and recreates
 *   them. Content you add or edit and untick is never touched. Globals are overwritten.
 * - Creates a local admin login (`localAdmin` below) if it doesn't exist yet. An existing one is
 *   left alone, so a changed password sticks. The values are for this local database only.
 * - Not the old-site migration (Phase 5).
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { type CollectionSlug, getPayload, type Payload } from 'payload'

import arMessages from '../../messages/ar.json'
import enMessages from '../../messages/en.json'
import config from '../payload.config'
import * as content from './content'
import { applyDprs } from './dprs-apply'
import { type Locale, resolve, withIds } from './helpers'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const ctx = { disableRevalidate: true }

function assertLocal() {
  // The local database is a SQLite file inside this project (default file:./data/chargeplus.db).
  // Servers keep theirs outside the app folder, so anything else is refused.
  const url = process.env.DATABASE_URL || 'file:./data/chargeplus.db'
  const file = url.startsWith('file:') ? path.resolve(url.slice('file:'.length)) : ''
  if (process.env.NODE_ENV === 'production' || !file.startsWith(path.join(root, 'data') + path.sep)) {
    throw new Error(`Refusing to seed: this script only runs against the local database in ./data (got "${url}").`)
  }
}

/** Local-only admin login. The seed refuses to run against anything but a local database. */
export const localAdmin = {
  email: 'admin@chargeplus.local',
  password: 'chargeplus-local',
  name: 'Local admin',
}

async function ensureLocalAdmin(payload: Payload): Promise<boolean> {
  const { totalDocs } = await payload.count({ collection: 'users', where: { email: { equals: localAdmin.email } } })
  if (totalDocs) return false
  await payload.create({ collection: 'users', data: { ...localAdmin, roles: ['admin'] } })
  return true
}

type Doc = { id: number } & Record<string, unknown>

/** Create in English, then fill the Arabic locale of the same document. */
async function createBi(payload: Payload, collection: CollectionSlug, data: unknown, placeholder = true): Promise<Doc> {
  const en = resolve(data, 'en') as Record<string, unknown>
  const created = (await payload.create({
    collection,
    locale: 'en',
    data: { ...en, isPlaceholder: placeholder, generateSlug: false },
    context: ctx,
    depth: 0,
  } as never)) as unknown as Doc
  const ar = resolve(data, 'ar') as Record<string, unknown>
  await payload.update({
    collection,
    id: created.id,
    locale: 'ar',
    data: withIds(ar, created) as never,
    context: ctx,
    depth: 0,
  } as never)
  return created
}

/** Update both languages of an existing document (the Arabic pass reuses the saved row ids). */
async function updateBi(payload: Payload, collection: CollectionSlug, id: number, data: unknown): Promise<Doc> {
  const saved = (await payload.update({
    collection,
    id,
    locale: 'en',
    data: resolve(data, 'en') as never,
    context: ctx,
    depth: 0,
  } as never)) as unknown as Doc
  await payload.update({
    collection,
    id,
    locale: 'ar',
    data: withIds(resolve(data, 'ar'), saved) as never,
    context: ctx,
    depth: 0,
  } as never)
  return saved
}

async function wipe(payload: Payload, collection: CollectionSlug) {
  const { docs } = await payload.find({
    collection,
    where: { isPlaceholder: { equals: true } },
    limit: 1000,
    depth: 0,
    pagination: false,
  } as never)
  // Subcategories before their parents (a category with subcategories can't be deleted).
  const sorted = [...(docs as { id: number; parent?: unknown }[])].sort((a, b) => Number(Boolean(b.parent)) - Number(Boolean(a.parent)))
  let removed = 0
  for (const d of sorted) {
    try {
      await payload.delete({ collection, id: d.id, context: ctx } as never)
      removed++
    } catch (e) {
      // A placeholder category that real products (or kept subcategories) still use stays; it is updated below.
      if (collection !== 'product-categories') throw e
    }
  }
  return removed
}

async function upload(
  payload: Payload,
  file: { data: Buffer; name: string; mimetype: string },
  alt: { en: string; ar: string },
  placeholder = true,
): Promise<number> {
  const doc = (await payload.create({
    collection: 'media',
    locale: 'en',
    data: { alt: alt.en, isPlaceholder: placeholder },
    file: { ...file, size: file.data.length },
    context: ctx,
  })) as unknown as Doc
  await payload.update({ collection: 'media', id: doc.id, locale: 'ar', data: { alt: alt.ar }, context: ctx })
  return doc.id
}

async function main() {
  assertLocal()
  const payload = await getPayload({ config })
  const log = (m: string) => payload.logger.info(`[seed] ${m}`)

  log(
    (await ensureLocalAdmin(payload))
      ? `created local admin ${localAdmin.email} (password in src/seed/index.ts)`
      : `local admin ${localAdmin.email} already exists, left as is`,
  )

  // Dependents first, so relationships never point at deleted documents.
  const order: CollectionSlug[] = [
    'pages',
    'posts',
    'case-studies',
    'products',
    'plan-features',
    'faqs',
    'industries',
    'services',
    'plans',
    'product-categories',
    'brands',
    'post-categories',
    'guides',
    'testimonials',
    'clients',
    'partners',
    'team',
    'jobs',
    'media',
  ]
  for (const c of order) {
    const n = await wipe(payload, c)
    if (n) log(`removed ${n} placeholder ${c}`)
  }
  for (const from of ['/en/home', '/ar/home']) {
    await payload.delete({ collection: 'redirects', where: { from: { equals: from } }, context: ctx })
  }

  /* ---- Media: client logos (from the old site) and generated product images */
  const logoIds: Record<string, number> = {}
  const clientIds: Record<string, number> = {}
  for (const [i, c] of content.clientLogos.entries()) {
    const data = await readFile(path.join(root, c.file))
    logoIds[c.slug] = await upload(
      payload,
      { data, name: `${c.slug}.webp`, mimetype: 'image/webp' },
      { en: `${c.name} logo`, ar: `شعار ${c.name}` },
    )
    const client = await createBi(payload, 'clients', {
      slug: c.slug,
      name: c.name,
      logo: logoIds[c.slug],
      showInMarquee: true,
      order: (i + 1) * 10,
    })
    clientIds[c.slug] = client.id
  }
  log(`clients: ${content.clientLogos.length}`)

  /* ---- Services, industries */
  const serviceIds: Record<string, number> = {}
  for (const s of content.services) serviceIds[s.slug] = (await createBi(payload, 'services', s)).id
  const industryIds: Record<string, number> = {}
  for (const { _services, ...i } of content.industries) {
    industryIds[i.slug] = (
      await createBi(payload, 'industries', { ...i, services: _services.map((s) => serviceIds[s]) })
    ).id
  }
  log(`services: ${content.services.length}, industries: ${content.industries.length}`)

  /* ---- Testimonials, case studies */
  const testimonialIds: number[] = []
  for (const t of content.testimonials) testimonialIds.push((await createBi(payload, 'testimonials', t)).id)
  for (const { _industry, _services, _logo, _testimonial, ...c } of content.caseStudies) {
    await createBi(payload, 'case-studies', {
      ...c,
      _status: 'published',
      industry: _industry ? industryIds[_industry] : null,
      services: _services.map((s) => serviceIds[s]),
      clientLogo: _logo ? logoIds[_logo] : null,
      testimonial: _testimonial !== undefined ? testimonialIds[_testimonial] : null,
    })
  }
  log(`case studies: ${content.caseStudies.length}`)

  /* ---- Plans + comparison: the real Core+/Advance+/Prime+ sheets, so not placeholder content.
   * Created once; after that they are edited in the admin and the seed leaves them alone. */
  const { totalDocs: existingPlans } = await payload.count({ collection: 'plans' })
  if (existingPlans) {
    log(`plans: ${existingPlans} already exist, left as is`)
  } else {
    const planIds: number[] = []
    for (const p of content.plans) planIds.push((await createBi(payload, 'plans', p, false)).id)
    for (const { _values, ...f } of content.planFeatures) {
      await createBi(
        payload,
        'plan-features',
        {
          ...f,
          values: _values.map((v, i) =>
            typeof v === 'string'
              ? { plan: planIds[i], availability: v }
              : { plan: planIds[i], availability: 'text', note: { __bi: true, en: v[0], ar: v[1] } },
          ),
        },
        false,
      )
    }
    log(`plans: ${planIds.length}, comparison rows: ${content.planFeatures.length}`)
  }

  /* ---- FAQs */
  for (const { _services, ...f } of content.faqs) {
    await createBi(payload, 'faqs', { ...f, services: _services.map((s) => serviceIds[s]) })
  }

  /* ---- Products: real stock is created once and then left alone (prices edited in the admin stick) */
  const brandIds: Record<string, number> = {}
  for (const { real, ...br } of content.brands) {
    const existing = await payload.find({ collection: 'brands', where: { name: { equals: br.name } }, limit: 1, depth: 0 })
    brandIds[br.name] = existing.docs[0]?.id ?? (await createBi(payload, 'brands', br, !real)).id
  }
  const categoryIds: Record<string, number> = {}
  for (const { _parent, ...c } of content.productCategories as ((typeof content.productCategories)[number] & {
    _parent?: string
  })[]) {
    const data = { ...c, parent: _parent ? categoryIds[_parent] : undefined }
    const existing = await payload.find({ collection: 'product-categories', where: { slug: { equals: c.slug } }, limit: 1, depth: 0 })
    const id = existing.docs[0]?.id
    categoryIds[c.slug] = id ? (await updateBi(payload, 'product-categories', id, data)).id : (await createBi(payload, 'product-categories', data)).id
  }
  let added = 0
  for (const { _category, brand, ...p } of content.products) {
    const { totalDocs } = await payload.count({ collection: 'products', where: { slug: { equals: p.slug } } })
    if (totalDocs) continue
    await createBi(payload, 'products', { ...p, category: categoryIds[_category], brand: brandIds[brand] }, false)
    added++
  }
  log(`products: ${added} added, ${content.products.length - added} already there`)

  /* ---- Insights, guides */
  const postCategoryIds: Record<string, number> = {}
  for (const c of content.postCategories) postCategoryIds[c.slug] = (await createBi(payload, 'post-categories', c)).id
  for (const { _category, _services, _cover, _real, ...p } of content.posts) {
    // Real posts aren't deleted by a re-run, so add them only once.
    if (_real && (await payload.count({ collection: 'posts', where: { slug: { equals: p.slug } } })).totalDocs) continue
    const coverImage = _cover
      ? await upload(
          payload,
          { data: await readFile(path.join(root, _cover.file)), name: path.basename(_cover.file), mimetype: 'image/png' },
          { en: _cover.alt[0], ar: _cover.alt[1] },
          !_real,
        )
      : undefined
    await createBi(
      payload,
      'posts',
      {
        ...p,
        _status: 'published',
        coverImage,
        category: postCategoryIds[_category],
        relatedServices: _services.map((s) => serviceIds[s]),
      },
      !_real,
    )
  }
  for (const g of content.guides) await createBi(payload, 'guides', g)
  log(`posts: ${content.posts.length}, guides: ${content.guides.length}`)

  /* ---- Company */
  for (const { file, ...p } of content.partners) {
    const logo = await upload(
      payload,
      { data: await readFile(path.join(root, file)), name: `${p.slug}.png`, mimetype: 'image/png' },
      { en: `${p.name} logo`, ar: `شعار ${p.name}` },
    )
    await createBi(payload, 'partners', { ...p, logo })
  }
  for (const m of content.team) await createBi(payload, 'team', m)
  for (const j of content.jobs) await createBi(payload, 'jobs', j)

  /* ---- Pages */
  const home = await createBi(payload, 'pages', {
    ...content.homePage({ en: enMessages.Hero, ar: arMessages.Hero }),
    _status: 'published',
  })
  for (const p of content.pages) await createBi(payload, 'pages', { ...p, _status: 'published' })
  log(`pages: ${content.pages.length + 1}`)

  // Example redirects (old site → new). Phase 5 generates the full list from the old database.
  for (const from of ['/en/home', '/ar/home']) {
    await payload.create({
      collection: 'redirects',
      data: { from, to: { type: 'reference', reference: { relationTo: 'pages', value: home.id } } },
      context: ctx,
    })
  }

  /* ---- Form recipients: info@ (confirmed 2026-12-09) for the contact form and service requests.
   * Created as verified without emailing a code, because this is local/staging setup data; on a
   * real deployment an admin adds and verifies it under Settings → Recipient emails. */
  const infoEmail = 'info@chargepluscs.com'
  const existing = await payload.find({ collection: 'recipient-emails', where: { email: { equals: infoEmail } }, limit: 1 })
  const info =
    existing.docs[0] ??
    (await payload.create({
      collection: 'recipient-emails',
      data: { email: infoEmail, label: 'Main inbox' },
      context: { ...ctx, skipCode: true },
    }))
  if (info.status !== 'verified') {
    await payload.update({
      collection: 'recipient-emails',
      id: info.id,
      data: {},
      context: { ...ctx, recipientVerified: { by: 'seed (setup data)' } },
    })
  }

  /* ---- Globals */
  const g = (locale: Locale, data: unknown) => resolve(data, locale) as Record<string, unknown>
  const settings = {
    whatsapp: { egypt: '201080855155' },
    phones: [{ number: '+20 108 085 5155' }, { number: '+20 103 322 5375' }],
    email: 'info@chargepluscs.com',
    careersEmail: 'info@chargepluscs.com', // PLACEHOLDER: a dedicated careers address?
    formRecipients: { contact: [info.id], serviceRequests: [info.id] },
    clientPortalUrl: '',
    offices: content.offices,
    socials: {
      facebook: 'https://www.facebook.com/ghchargerplus',
      instagram: 'https://www.instagram.com/chargeplus92',
      youtube: 'https://www.youtube.com/@ChargePlus-cpcs',
      tiktok: 'https://www.tiktok.com/@chargepluscs',
      linkedin: 'https://www.linkedin.com/', // PLACEHOLDER: company page URL
    },
    announcement: {
      enabled: true,
      badge: { __bi: true, en: enMessages.Announcement.badge, ar: arMessages.Announcement.badge },
      text: { __bi: true, en: enMessages.Announcement.text, ar: arMessages.Announcement.text },
      cta: { __bi: true, en: enMessages.Announcement.cta, ar: arMessages.Announcement.cta },
      href: '/plans',
    },
    // The ID is looked up from the URL on save; this one is used if YouTube can't be reached.
    youtube: {
      channelUrl: 'https://www.youtube.com/@ChargePlus-cpcs',
      channelId: 'UCbJQzj0c8xQ1dFxoJXbYz7A',
      enabled: true,
      homeCount: 3,
    },
    assistant: { enabled: false },
  }
  const savedSettings = await payload.updateGlobal({
    slug: 'site-settings',
    locale: 'en',
    data: g('en', settings) as never,
    context: ctx,
  })
  await payload.updateGlobal({
    slug: 'site-settings',
    locale: 'ar',
    data: withIds(g('ar', settings), savedSettings) as never,
    context: ctx,
  })

  const nav = (k: string) => ({ __bi: true, en: (enMessages.Common.nav as Record<string, string>)[k], ar: (arMessages.Common.nav as Record<string, string>)[k] })
  const header = {
    navItems: [
      { label: nav('services'), href: '/services', submenu: 'services', allLabel: nav('allServices') },
      { label: nav('products'), href: '/products', submenu: 'products', allLabel: nav('allProducts') },
      { label: nav('plans'), href: '/plans', submenu: 'none' },
      { label: nav('caseStudies'), href: '/case-studies', submenu: 'none' },
      { label: nav('insights'), href: '/insights', submenu: 'none' },
      { label: nav('contact'), href: '/contact', submenu: 'none' },
    ],
    cta: {
      label: { __bi: true, en: enMessages.Common.cta.assessment, ar: arMessages.Common.cta.assessment },
      href: '/free-it-assessment',
    },
    showClientPortal: true,
  }
  const savedHeader = await payload.updateGlobal({ slug: 'header', locale: 'en', data: g('en', header) as never, context: ctx })
  await payload.updateGlobal({ slug: 'header', locale: 'ar', data: withIds(g('ar', header), savedHeader) as never, context: ctx })

  const F = (k: string) => ({ __bi: true, en: (enMessages.Footer as Record<string, string>)[k], ar: (arMessages.Footer as Record<string, string>)[k] })
  const footer = {
    tagline: F('tagline'),
    columns: [
      {
        title: F('company'),
        links: [
          { label: F('about'), href: '/about' },
          { label: nav('caseStudies'), href: '/case-studies' },
          { label: nav('plans'), href: '/plans' },
          { label: nav('products'), href: '/products' },
          { label: F('careers'), href: '/careers' },
          { label: F('contactUs'), href: '/contact' },
        ],
      },
      {
        title: F('resources'),
        links: [
          { label: nav('insights'), href: '/insights' },
          { label: F('videos'), href: '/videos' },
          { label: F('guides'), href: '/#insights' },
          { label: F('healthCheck'), href: '/#health-check' },
        ],
      },
    ],
    legalLinks: [
      { label: F('privacy'), href: '/privacy' },
      { label: F('terms'), href: '/terms' },
    ],
  }
  const savedFooter = await payload.updateGlobal({ slug: 'footer', locale: 'en', data: g('en', footer) as never, context: ctx })
  await payload.updateGlobal({ slug: 'footer', locale: 'ar', data: withIds(g('ar', footer), savedFooter) as never, context: ctx })
  log('globals: site settings, header, footer')

  /* ---- DPRS: page, FAQs, homepage spotlight, menu/footer links, plan row (real content) */
  await applyDprs(payload, log)

  log('done — PLACEHOLDER content loaded in English and Arabic.')
  process.exit(0)
}

// Top-level await: `payload run` exits as soon as the module finishes evaluating.
try {
  await main()
} catch (err) {
  console.error(err)
  process.exit(1)
}
