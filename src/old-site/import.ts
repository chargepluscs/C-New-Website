/**
 * Imports the old Laravel site's content into this site (plan: docs/OLD_SITE_MIGRATION.md).
 *
 *   npm run old-site:import -- --data data/old-site/old-site.json --uploads ../chargepluscscms-main/public/uploads [--dry-run] [--refresh]
 *
 * - Runs on a local database file only (the result is uploaded to the server; see the plan §4).
 * - --dry-run changes nothing and writes the report (data/old-site/import-report.md).
 * - Safe to run again: products are matched by slug, redirects by their old path. A product that
 *   already exists only gets its empty fields filled (images, alt and meta texts); prices, stock,
 *   texts and specs typed in the admin are never overwritten.
 * - --refresh rewrites the generated texts and specs of products this import created before
 *   (not their images, prices or stock). Use it after improving the parsers; it overwrites
 *   edits made to those texts in the admin.
 * - Never touches the logo, icon, favicon or Site Settings (decision D7).
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { JSDOM } from 'jsdom'
import { type CollectionSlug, getPayload } from 'payload'
import { convertHTMLToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'

import config from '../payload.config'
import { products as seedProducts } from '../seed/content'
import { galleryAlt, metaDescription, metaTitle, ownProductMeta, type SpecRow } from './copy'
import { CASE_STUDY_SLUGS, LOCALES, planProducts, planRedirects, type ProductPlan, type RedirectPlan } from './plan'
import { planPartnerPost, planSfa, storyCovers } from './stories'
import { slugify } from './text'
import type { Bi, OldSite } from './types'

const ctx = { disableRevalidate: true }
type Locale = (typeof LOCALES)[number]
type Doc = Record<string, unknown> & { id: number }
type Meta = { title?: string | null; description?: string | null; image?: unknown }

/* ------------------------------------------------------------------ Arguments */

function args() {
  const a = process.argv.slice(2)
  const get = (name: string) => {
    const i = a.indexOf(`--${name}`)
    return i >= 0 ? a[i + 1] : undefined
  }
  const data = get('data') ?? 'data/old-site/old-site.json'
  const uploads = get('uploads') ?? '../chargepluscscms-main/public/uploads'
  const dryRun = a.includes('--dry-run')
  return {
    data: path.resolve(data),
    uploads: path.resolve(uploads),
    dryRun,
    refresh: a.includes('--refresh'),
    report: path.resolve(get('report') ?? `data/old-site/import-report${dryRun ? '-dry-run' : ''}.md`),
  }
}

function assertLocalFile() {
  const url = process.env.DATABASE_URL || 'file:./data/chargeplus.db'
  if (process.env.NODE_ENV === 'production' || !url.startsWith('file:')) {
    throw new Error(`Refusing to import: run this against a local database file (got "${url}"). See docs/OLD_SITE_MIGRATION.md §4.`)
  }
}

/* ------------------------------------------------------------------ Report */

class Report {
  lines: string[] = []
  counts: Record<string, number> = {}
  problems: string[] = []
  count(key: string, n = 1) {
    this.counts[key] = (this.counts[key] ?? 0) + n
  }
  add(line = '') {
    this.lines.push(line)
  }
  problem(line: string) {
    this.problems.push(line)
  }
}

const esc = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ')

/* ------------------------------------------------------------------ Helpers */

const MIME: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.jfif': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' }

async function readUpload(dir: string, file: string): Promise<{ data: Buffer; name: string; mimetype: string } | null> {
  const ext = path.extname(file).toLowerCase()
  const mimetype = MIME[ext]
  if (!mimetype) return null
  try {
    const data = await readFile(path.join(dir, file))
    const base = path.basename(file)
    return { data, name: ext === '.jfif' ? base.replace(/\.jfif$/i, '.jpg') : base, mimetype }
  } catch {
    return null
  }
}

const emptyMeta = (m: Meta | null | undefined) => !m?.title && !m?.description
const relId = (v: unknown): number | null =>
  typeof v === 'number' ? v : v && typeof v === 'object' && 'id' in v ? Number((v as { id: number }).id) : null

/** EN rows as the form sends them: template rows by key, our own rows with a label. */
const specsEn = (rows: SpecRow[]) => rows.map((r) => (r.key ? { key: r.key, value: r.value.en } : { key: null, label: r.label!.en, value: r.value.en }))

/** AR rows aligned to the saved EN rows (the hook reorders them), keeping each row's id. */
function specsAr(rows: SpecRow[], saved: { id?: string | null; key?: string | null; label?: string | null }[]) {
  return saved.map((s) => {
    const r = s.key ? rows.find((x) => x.key === s.key) : rows.find((x) => !x.key && x.label?.en === s.label)
    if (!r) return { id: s.id, key: s.key ?? null }
    return r.key ? { id: s.id, key: r.key, value: r.value.ar } : { id: s.id, key: null, label: r.label!.ar, value: r.value.ar }
  })
}

/* ------------------------------------------------------------------ Main */

async function main() {
  const opt = args()
  assertLocalFile()
  const data = JSON.parse(await readFile(opt.data, 'utf8')) as OldSite
  const payload = await getPayload({ config })
  const report = new Report()
  const log = (m: string) => payload.logger.info(`[old-site] ${m}`)
  const editorConfig = await editorConfigFactory.default({ config: payload.config })
  const toRichText = (html: string) => convertHTMLToLexical({ editorConfig, html, JSDOM })
  const write = !opt.dryRun

  log(`${opt.dryRun ? 'DRY RUN: nothing will be changed. ' : ''}Old data exported ${data.exportedAt ?? '(unknown date)'}`)

  /* ---- What the new site has already */
  const all = async <T extends Doc>(collection: CollectionSlug, extra: Record<string, unknown> = {}) =>
    (await payload.find({ collection, limit: 10000, pagination: false, depth: 0, locale: 'en', ...extra } as never)).docs as unknown as T[]
  const products = await all<Doc & { slug: string }>('products')
  const productBySlug = new Map(products.map((p) => [p.slug, p]))
  const categories = new Map((await all<Doc & { slug: string }>('product-categories')).map((c) => [c.slug, c.id]))
  const brands = new Map((await all<Doc & { name: string }>('brands')).map((b) => [b.name.toLowerCase(), b.id]))
  const services = new Map((await all<Doc & { slug: string }>('services')).map((s) => [s.slug, s.id]))
  const redirectsFrom = new Set((await all<Doc & { from: string }>('redirects')).map((r) => r.from))

  for (const slug of ['laptops', 'cameras', 'recorders', 'surveillance']) {
    if (!categories.has(slug)) throw new Error(`The product category "${slug}" is missing. Create it (or run the seed) first.`)
  }

  /* ---- Media */
  const uploaded = new Map<string, number>()
  async function upload(dir: string, file: string, alt: Bi, where: string): Promise<number | null> {
    const key = `${dir}/${file}`
    if (uploaded.has(key)) return uploaded.get(key)!
    const f = await readUpload(path.join(opt.uploads, dir), file)
    if (!f) {
      report.problem(`Missing image \`${dir}/${file}\` (${where})`)
      report.count('images missing')
      return null
    }
    report.count('images uploaded')
    if (!write) return -1
    const doc = (await payload.create({
      collection: 'media',
      locale: 'en',
      data: { alt: alt.en, isPlaceholder: false },
      file: { ...f, size: f.data.length },
      context: ctx,
    })) as unknown as Doc
    await payload.update({ collection: 'media', id: doc.id, locale: 'ar', data: { alt: alt.ar }, context: ctx })
    uploaded.set(key, doc.id)
    return doc.id
  }

  /* ---- Brands */
  // "Already in the new site" means the seeded real stock (the same list on every run, so a rerun
  // plans the same titles). Products made by an earlier run are matched by slug like the rest.
  const seeded = new Set(seedProducts.map((p) => p.slug).filter((slug) => productBySlug.has(slug)))
  const plans = planProducts(data, { existingSlugs: seeded })
  for (const name of new Set(plans.map((p) => p.brand))) {
    if (brands.has(name.toLowerCase())) continue
    report.count('brands created')
    report.add(`- New brand: **${name}**`)
    brands.set(name.toLowerCase(), write ? ((await payload.create({ collection: 'brands', data: { name, slug: slugify(name), generateSlug: false, isPlaceholder: false }, context: ctx })) as unknown as Doc).id : -1)
  }

  /* ---- Products */
  const productIds = new Map<string, number>()
  const productSection: string[] = []

  for (const plan of plans) {
    const existing = productBySlug.get(plan.slug)
    const c = plan.copy
    const where = `${plan.copy.title.en} (old #${plan.oldIds.join(', #')})`
    try {
      if (existing && (plan.existing || !opt.refresh)) {
        // Fill only what's empty: images (with alt texts) and meta texts.
        // Read each language on its own: with locale "all" the SEO group comes back as {title: {en, ar}}.
        type Full = Doc & { title: string; condition?: string | null; images?: unknown[] | null; meta?: Meta | null; specs?: { key?: string | null; value?: string | null }[] | null }
        const read = async (locale: Locale) =>
          (await payload.findByID({ collection: 'products', id: existing.id, depth: 0, locale, fallbackLocale: false } as never)) as unknown as Full
        const full = { en: await read('en'), ar: await read('ar') }
        // A product that was already in the new site is described by its own specs, not the old listing's.
        const meta = plan.existing ? ownProductMeta(full.en, full.ar) : { title: c.metaTitle, description: c.metaDescription }
        const changes: string[] = []
        let images = (full.en.images ?? []).map(relId).filter((x): x is number => x !== null)
        if (!images.length && plan.images.length) {
          images = []
          for (const [i, file] of plan.images.entries()) {
            const id = await upload('products', file, galleryAlt(c.alt, i), where)
            if (id) images.push(id)
          }
          if (images.length) changes.push(`${images.length} image(s)`)
        }
        const metaFor = (l: Locale) => {
          const cur = full[l].meta ?? {}
          return emptyMeta(cur)
            ? { title: meta.title[l], description: meta.description[l], image: images[0] ?? relId(cur.image) ?? null }
            : null
        }
        const metas = { en: metaFor('en'), ar: metaFor('ar') }
        if (metas.en) changes.push('meta EN')
        if (metas.ar) changes.push('meta AR')
        if (changes.length && write) {
          if (images.length || metas.en) {
            await payload.update({
              collection: 'products',
              id: existing.id,
              locale: 'en',
              data: { ...(images.length ? { images } : {}), ...(metas.en ? { meta: metas.en } : {}) },
              context: ctx,
            } as never)
          }
          if (metas.ar) await payload.update({ collection: 'products', id: existing.id, locale: 'ar', data: { meta: metas.ar }, context: ctx } as never)
        }
        report.count(changes.length ? 'products filled in' : 'products already complete')
        productIds.set(plan.slug, existing.id)
        productSection.push(productRow(plan, existing ? (changes.length ? `kept; filled ${changes.join(', ')}` : 'kept, nothing to fill') : ''))
        continue
      }

      const base = {
        title: c.title.en,
        category: categories.get(plan.category),
        brand: brands.get(plan.brand.toLowerCase()),
        sku: plan.sku,
        condition: plan.condition,
        summary: c.summary.en,
        description: c.description.en,
        specs: specsEn(c.specs),
        meta: { title: c.metaTitle.en, description: c.metaDescription.en },
      }

      if (existing) {
        // --refresh: rewrite the generated texts of a product this import created.
        report.count('products refreshed')
        productIds.set(plan.slug, existing.id)
        productSection.push(productRow(plan, 'refreshed'))
        if (!write) continue
        const full = (await payload.findByID({ collection: 'products', id: existing.id, depth: 0, locale: 'en' })) as unknown as Doc & { images?: unknown[]; meta?: Meta }
        const image = relId(full.images?.[0]) ?? null
        const saved = (await payload.update({
          collection: 'products',
          id: existing.id,
          locale: 'en',
          data: { ...base, meta: { ...base.meta, image } },
          context: ctx,
        } as never)) as unknown as Doc & { specs: { id: string; key: string | null; label: string | null }[] }
        await payload.update({
          collection: 'products',
          id: existing.id,
          locale: 'ar',
          data: { title: c.title.ar, summary: c.summary.ar, description: c.description.ar, specs: specsAr(c.specs, saved.specs), meta: { title: c.metaTitle.ar, description: c.metaDescription.ar, image } },
          context: ctx,
        } as never)
        continue
      }

      // New product.
      report.count('products created')
      productSection.push(productRow(plan, 'new'))
      if (!write) {
        for (const [i, file] of plan.images.entries()) await upload('products', file, galleryAlt(c.alt, i), where)
        productIds.set(plan.slug, -1)
        continue
      }
      const images: number[] = []
      for (const [i, file] of plan.images.entries()) {
        const id = await upload('products', file, galleryAlt(c.alt, i), where)
        if (id) images.push(id)
      }
      let saved: Doc & { specs: { id: string; key: string | null; label: string | null }[] }
      try {
        saved = (await payload.create({
          collection: 'products',
          locale: 'en',
          data: {
            ...base,
            images,
            meta: { ...base.meta, image: images[0] ?? null },
            slug: plan.slug,
            generateSlug: false,
            priceEgp: 0, // D2: "Ask for price" until prices are entered in the admin
            inStock: plan.inStock,
            featured: plan.featured,
            isPlaceholder: false,
          },
          context: ctx,
        } as never)) as never
      } catch (e) {
        // Don't leave orphan images behind.
        for (const id of images) await payload.delete({ collection: 'media', id, context: ctx }).catch(() => {})
        throw e
      }
      await payload.update({
        collection: 'products',
        id: saved.id,
        locale: 'ar',
        data: {
          title: c.title.ar,
          summary: c.summary.ar,
          description: c.description.ar,
          specs: specsAr(c.specs, saved.specs),
          meta: { title: c.metaTitle.ar, description: c.metaDescription.ar, image: images[0] ?? null },
        },
        context: ctx,
      } as never)
      productIds.set(plan.slug, saved.id)
    } catch (e) {
      report.count('products failed')
      report.problem(`**Failed:** ${where}: ${(e as Error).message}${(e as { data?: { errors?: { message: string }[] } }).data?.errors?.map((x) => ` ${x.message}`).join(';') ?? ''}`)
    }
  }
  log(`products: ${JSON.stringify(report.counts)}`)

  /* ---- Insights post: the partner announcement */
  const postPlan = planPartnerPost(data)
  let postSection = ''
  if (postPlan) {
    const found = (await payload.find({ collection: 'posts', where: { slug: { equals: postPlan.slug } }, limit: 1, depth: 0, draft: true } as never)).docs[0] as unknown as Doc | undefined
    if (found) {
      report.count('posts already there')
      postSection = `- Already there: \`/insights/${postPlan.slug}\` (left as it is)`
    } else {
      report.count('posts created')
      postSection = postRow(postPlan)
      if (write) {
        let categoryId = (await payload.find({ collection: 'post-categories', where: { slug: { equals: 'news' } }, limit: 1, depth: 0 })).docs[0]?.id
        if (!categoryId) {
          const cat = (await payload.create({ collection: 'post-categories', locale: 'en', data: { title: 'News', slug: 'news', generateSlug: false, isPlaceholder: false }, context: ctx } as never)) as unknown as Doc
          await payload.update({ collection: 'post-categories', id: cat.id, locale: 'ar', data: { title: 'أخبار' }, context: ctx } as never)
          categoryId = cat.id
        }
        const cover = postPlan.cover ? await upload('blog', postPlan.cover, postPlan.title, postPlan.title.en) : null
        const doc = (await payload.create({
          collection: 'posts',
          locale: 'en',
          data: {
            title: postPlan.title.en,
            excerpt: postPlan.excerpt.en,
            body: toRichText(postPlan.bodyHtml.en),
            category: categoryId,
            coverImage: cover,
            publishedAt: postPlan.publishedAt,
            readingMinutes: postPlan.readingMinutes,
            relatedServices: postPlan.services.map((s) => services.get(s)).filter(Boolean),
            slug: postPlan.slug,
            generateSlug: false,
            isPlaceholder: false,
            _status: 'published',
            meta: { title: postPlan.metaTitle.en, description: postPlan.metaDescription.en, image: cover },
          },
          context: ctx,
        } as never)) as unknown as Doc
        await payload.update({
          collection: 'posts',
          id: doc.id,
          locale: 'ar',
          data: {
            title: postPlan.title.ar,
            excerpt: postPlan.excerpt.ar,
            body: toRichText(postPlan.bodyHtml.ar),
            _status: 'published',
            meta: { title: postPlan.metaTitle.ar, description: postPlan.metaDescription.ar, image: cover },
          },
          context: ctx,
        } as never)
      } else if (postPlan.cover) await upload('blog', postPlan.cover, postPlan.title, postPlan.title.en)
    }
  }

  /* ---- SFA: a draft case study */
  const sfa = planSfa(data)
  let sfaSection = ''
  if (sfa) {
    const found = (await payload.find({ collection: 'case-studies', where: { slug: { equals: sfa.slug } }, limit: 1, depth: 0, draft: true } as never)).docs[0] as unknown as Doc | undefined
    if (found) {
      report.count('case studies already there')
      sfaSection = `- Already there: \`/case-studies/${sfa.slug}\` (left as it is)`
    } else {
      report.count('case studies created (draft)')
      sfaSection = caseStudyRow(sfa)
      const cover = sfa.cover ? await upload('blog', sfa.cover, { en: 'SFA case study', ar: 'دراسة حالة SFA' }, 'SFA') : null
      if (write) {
        const doc = (await payload.create({
          collection: 'case-studies',
          locale: 'en',
          draft: true,
          data: {
            title: sfa.title.en,
            client: sfa.client,
            summary: sfa.summary.en,
            challenge: toRichText(sfa.challengeHtml),
            solution: toRichText(sfa.solutionHtml),
            results: toRichText(sfa.resultsHtml),
            coverImage: cover,
            services: sfa.services.map((s) => services.get(s)).filter(Boolean),
            publishedAt: sfa.publishedAt,
            slug: sfa.slug,
            generateSlug: false,
            isPlaceholder: false,
            _status: 'draft',
            meta: { title: sfa.metaTitle.en, description: sfa.metaDescription.en, image: cover },
          },
          context: ctx,
        } as never)) as unknown as Doc
        await payload.update({
          collection: 'case-studies',
          id: doc.id,
          locale: 'ar',
          draft: true,
          data: { title: sfa.title.ar, client: sfa.client, summary: sfa.summary.ar, _status: 'draft', meta: { title: sfa.metaTitle.ar, description: sfa.metaDescription.ar, image: cover } },
          context: ctx,
        } as never)
      }
    }
  }

  /* ---- The five rewritten case studies: cover image and meta texts, only where empty */
  const csLines: string[] = []
  for (const { oldId, image, blog } of storyCovers(data, Object.keys(CASE_STUDY_SLUGS).map(Number))) {
    const slug = CASE_STUDY_SLUGS[oldId]!
    type Cs = Doc & { title: string | null; summary?: string | null; coverImage?: unknown; meta?: Meta | null }
    const readCs = async (locale: Locale) =>
      (await payload.find({ collection: 'case-studies', where: { slug: { equals: slug } }, limit: 1, depth: 0, locale, fallbackLocale: false } as never)).docs[0] as unknown as Cs | undefined
    const en = await readCs('en')
    const ar = en ? await readCs('ar') : undefined
    const doc = en && ar ? { id: en.id, coverImage: en.coverImage, title: { en: en.title ?? '', ar: ar.title ?? en.title ?? '' }, summary: { en: en.summary, ar: ar.summary ?? en.summary }, meta: { en: en.meta, ar: ar.meta } } : undefined
    if (!doc) {
      csLines.push(`- \`${slug}\`: not in the new site, skipped`)
      continue
    }
    const changes: string[] = []
    let cover = relId(doc.coverImage)
    if (!cover) {
      cover = await upload('blog', image, doc.title, slug)
      if (cover) changes.push('cover image')
    }
    const metas = Object.fromEntries(
      LOCALES.map((l) => [
        l,
        emptyMeta(doc.meta?.[l])
          ? { title: metaTitle(doc.title[l], []), description: metaDescription(doc.summary[l] ?? ''), image: cover ?? null }
          : null,
      ]),
    ) as Record<Locale, Meta | null>
    for (const l of LOCALES) if (metas[l]) changes.push(`meta ${l.toUpperCase()}`)
    if (changes.length && write) {
      await payload.update({ collection: 'case-studies', id: doc.id, locale: 'en', data: { ...(cover ? { coverImage: cover } : {}), ...(metas.en ? { meta: metas.en } : {}), _status: 'published' }, context: ctx } as never)
      if (metas.ar) await payload.update({ collection: 'case-studies', id: doc.id, locale: 'ar', data: { meta: metas.ar, _status: 'published' }, context: ctx } as never)
    }
    report.count(changes.length ? 'case studies filled in' : 'case studies already complete')
    const old = blog.meta_description ? ` Old site meta description, not copied (the story was rewritten): _${esc(plain2(blog.meta_description))}_${blog.meta_description_ar ? ` / _${esc(plain2(blog.meta_description_ar))}_` : ''}` : ''
    csLines.push(`- \`${slug}\`: ${changes.length ? `filled ${changes.join(', ')}` : 'nothing to fill'}.${old}`)
  }

  /* ---- Redirects */
  const redirectLines: string[] = []
  const targetIds: Record<string, Map<string, number>> = { products: productIds }
  const idOf = async (collection: string, slug: string): Promise<number | null> => {
    if (!targetIds[collection]) targetIds[collection] = new Map()
    const m = targetIds[collection]!
    if (!m.has(slug)) {
      const d = (await payload.find({ collection: collection as CollectionSlug, where: { slug: { equals: slug } }, limit: 1, depth: 0, draft: true } as never)).docs[0] as unknown as Doc | undefined
      m.set(slug, d?.id ?? (write ? 0 : -1))
    }
    return m.get(slug) || null
  }
  for (const r of planRedirects(plans)) {
    if (redirectsFrom.has(r.from)) {
      report.count('redirects already there')
      continue
    }
    const value = 'url' in r.to ? null : await idOf(r.to.collection, r.to.slug)
    const to = 'url' in r.to ? { type: 'custom', url: r.to.url } : { type: 'reference', reference: { relationTo: r.to.collection, value } }
    if (!('url' in r.to) && !value) {
      report.problem(`Redirect \`${r.from}\`: target ${(r.to as { slug: string }).slug} not found, skipped`)
      report.count('redirects skipped')
      continue
    }
    report.count('redirects created')
    redirectLines.push(redirectRow(r))
    if (write) await payload.create({ collection: 'redirects', data: { from: r.from, to }, context: ctx } as never)
    redirectsFrom.add(r.from)
  }

  /* ---- Report */
  const links = plans.reduce((n, p) => n + p.strippedLinks, 0)
  const out = [
    `# Old-site import report${opt.dryRun ? ' (dry run: nothing was changed)' : ''}`,
    '',
    `Run ${new Date().toISOString()} · old data exported ${data.exportedAt ?? '?'} · database \`${process.env.DATABASE_URL || 'file:./data/chargeplus.db'}\``,
    '',
    '## Summary',
    '',
    ...Object.entries(report.counts).map(([k, v]) => `- ${k}: **${v}**`),
    `- links to ${'alsahaba.com.eg'} removed from the old texts: **${links}** (English and Arabic copies)`,
    '- logo, icon, favicon and Site Settings: **not touched** (D7)',
    '',
    ...(report.problems.length ? ['## Problems', '', ...report.problems.map((p) => `- ${p}`), ''] : []),
    ...(report.lines.length ? ['## Brands', '', ...report.lines, ''] : []),
    '## Products',
    '',
    'Every text below is written in both languages. Alt texts go on each image (gallery images add "– photo 2", …). Meta titles are the full page title (limit 60), meta descriptions limit 155.',
    '',
    ...productSection,
    '',
    '## Insights post',
    '',
    postSection,
    '',
    '## Case studies',
    '',
    sfaSection,
    ...csLines,
    '',
    '## Redirects',
    '',
    `${redirectLines.length} new (both languages). Old paths that already had a redirect were left alone.`,
    '',
    '<details><summary>All new redirects</summary>',
    '',
    ...redirectLines,
    '',
    '</details>',
    '',
  ].join('\n')
  await mkdir(path.dirname(opt.report), { recursive: true })
  await writeFile(opt.report, out)
  log(`done: ${JSON.stringify(report.counts)}`)
  if (report.problems.length) log(`${report.problems.length} problem(s), see the report`)
  log(`report: ${opt.report}`)
  process.exit(report.counts['products failed'] ? 1 : 0)
}

/* ------------------------------------------------------------------ Report rows */

const plain2 = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

function productRow(p: ProductPlan, status: string): string {
  const c = p.copy
  const specs = c.specs.map((r) => `${r.key ?? r.label?.en}: ${r.value.en}`).join(' · ')
  return [
    `### ${esc(c.title.en)}`,
    '',
    `\`/products/${p.slug}\` · ${status} · ${p.category} · ${p.brand} · ${p.condition} · old #${p.oldIds.join(', #')} · ${p.images.length} image(s)`,
    '',
    '| | English | Arabic |',
    '|---|---|---|',
    `| Title | ${esc(c.title.en)} | ${esc(c.title.ar)} |`,
    `| Summary | ${esc(c.summary.en)} | ${esc(c.summary.ar)} |`,
    `| Alt text | ${esc(c.alt.en)} | ${esc(c.alt.ar)} |`,
    `| Meta title | ${esc(c.metaTitle.en)} (${c.metaTitle.en.length}) | ${esc(c.metaTitle.ar)} (${c.metaTitle.ar.length}) |`,
    `| Meta description | ${esc(c.metaDescription.en)} (${c.metaDescription.en.length}) | ${esc(c.metaDescription.ar)} (${c.metaDescription.ar.length}) |`,
    '',
    `Specs: ${esc(specs) || '(none)'}`,
    ...(p.notes.length ? ['', ...p.notes.map((n) => `- ⚠ ${esc(n)}`)] : []),
    '',
  ].join('\n')
}

function postRow(p: NonNullable<ReturnType<typeof planPartnerPost>>): string {
  return [
    `- New, published: \`/insights/${p.slug}\` (category News), ${p.readingMinutes} min read, published ${p.publishedAt.slice(0, 10)}`,
    `- Meta title: ${esc(p.metaTitle.en)} / ${esc(p.metaTitle.ar)}`,
    `- Meta description (from the old site): ${esc(p.metaDescription.en)} / ${esc(p.metaDescription.ar)}`,
  ].join('\n')
}

function caseStudyRow(c: NonNullable<ReturnType<typeof planSfa>>): string {
  return [
    `- New, **draft**: \`/case-studies/${c.slug}\` "${esc(c.title.en)}". Before publishing: add the Arabic challenge/solution/results, the headline metric and its label, and result numbers. Its old URL redirects to the case studies list until then; point that redirect at the case study after publishing.`,
    `- Meta title: ${esc(c.metaTitle.en)} / ${esc(c.metaTitle.ar)}`,
    `- Meta description: ${esc(c.metaDescription.en)} / ${esc(c.metaDescription.ar)}`,
  ].join('\n')
}

function redirectRow(r: RedirectPlan): string {
  return `- \`${r.from}\` → ${'url' in r.to ? `\`${r.to.url}\`` : `${r.to.collection} \`${r.to.slug}\``}`
}

// Top-level await: `payload run` exits as soon as the module finishes evaluating.
try {
  await main()
} catch (err) {
  console.error(err)
  process.exit(1)
}
