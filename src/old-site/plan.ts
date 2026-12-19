/**
 * Old data → the list of things to create (pure, no database): products with their texts,
 * images and redirects. The import (import.ts) carries it out; the dry run only prints it.
 */
import { type ProductCopy, laptopCopy, surveillanceCopy } from './copy'
import { type LaptopSpecs, parseLaptop } from './laptops'
import { type SurveillanceSpecs, parseAllSurveillance } from './surveillance'
import { countLinks, slugify } from './text'
import type { OldProduct, OldSite } from './types'

export const COMPETITOR_HOST = 'alsahaba.com.eg'
const LAPTOP_CATEGORY = 3
const SURVEILLANCE_CATEGORY = 6

export type ProductPlan = {
  /** Old product ids this product replaces (more than one when the old site listed it twice). */
  oldIds: number[]
  slug: string
  /** Matched to a product that already exists in the new site (only its empty fields are filled). */
  existing: boolean
  category: 'laptops' | 'cameras' | 'recorders' | 'surveillance'
  brand: string
  sku: string
  condition: 'new' | 'used'
  inStock: boolean
  featured: boolean
  /** Old upload file names, main image first. */
  images: string[]
  copy: ProductCopy
  notes: string[]
  strippedLinks: number
}

export type PlanInput = {
  /** Slugs of the products that were in the new site before the import (the seeded real stock). */
  existingSlugs: Set<string>
}

/**
 * Old images of a product, as paths under uploads/products: the main one, then its gallery
 * (kept in a folder named after the product id), without the default placeholder.
 */
export function productImages(p: OldProduct, data: OldSite): string[] {
  const main = p.image && p.image !== 'default-image.png' ? [p.image] : []
  const gallery = data.product_images
    .filter((i) => i.product_id === p.id && i.image_path)
    .sort((a, b) => a.id - b.id)
    .map((i) => `${p.id}/${i.image_path}`)
  return [...new Set([...main, ...gallery])]
}

const cpuLabel = (s: LaptopSpecs) => s.cpu?.replace(/^Intel |^AMD /, '') ?? null

export function planProducts(data: OldSite, input: PlanInput): ProductPlan[] {
  const plans: ProductPlan[] = []

  /* ---- Laptops: one product per old listing; listings sharing a name get the CPU in the title. */
  const laptops = data.products.filter((p) => p.category_id === LAPTOP_CATEGORY).sort((a, b) => a.id - b.id)
  const parsed = laptops.map((p) => ({ p, s: parseLaptop(p) }))
  const groups = new Map<string, typeof parsed>()
  for (const x of parsed) {
    const base = `${x.s.brand} ${x.s.model}`
    groups.set(base, [...(groups.get(base) ?? []), x])
  }
  for (const [base, group] of groups) {
    const baseSlug = slugify(base)
    const titles = new Map<number, { title: string; existing: boolean }>()
    let rest = group
    if (input.existingSlugs.has(baseSlug)) {
      // The new site already has this model (real stock from the seed): the oldest listing is it.
      titles.set(group[0]!.p.id, { title: base, existing: true })
      rest = group.slice(1)
    }
    if (group.length === 1 && !titles.size) titles.set(group[0]!.p.id, { title: base, existing: false })
    else {
      // CPU first; where two listings share it, the graphics, then the screen, then the old id.
      const label = (x: (typeof rest)[number], level: number) =>
        [cpuLabel(x.s) ?? 'other CPU', level >= 1 ? x.s.gpu : null, level >= 2 && x.s.screenInch ? `${x.s.screenInch}"` : null, level >= 3 ? `#${x.p.id}` : null]
          .filter(Boolean)
          .join(', ')
      for (const x of rest) {
        let level = 0
        while (level < 3 && rest.some((y) => y !== x && label(y, level) === label(x, level))) level++
        titles.set(x.p.id, { title: `${base} (${label(x, level)})`, existing: false })
      }
    }
    for (const x of group) {
      const { title, existing } = titles.get(x.p.id)!
      plans.push({
        oldIds: [x.p.id],
        slug: slugify(title),
        existing,
        category: 'laptops',
        brand: x.s.brand,
        sku: x.s.model,
        condition: 'used',
        inStock: Boolean(x.p.is_available),
        featured: Boolean(x.p.featured),
        images: productImages(x.p, data),
        copy: laptopCopy(x.s, title),
        notes: [...x.s.notes, ...(group.length > 1 && !existing ? [`the old site listed ${group.length} "${base}" laptops; the title names the CPU to tell them apart`] : [])],
        strippedLinks: countLinks(x.p.description, COMPETITOR_HOST) + countLinks(x.p.description_ar, COMPETITOR_HOST),
      })
    }
  }

  /* ---- Cameras, recorders, the keyboard: the same model listed twice becomes one product. */
  const surv = data.products.filter((p) => p.category_id === SURVEILLANCE_CATEGORY).sort((a, b) => a.id - b.id)
  const specs = parseAllSurveillance(surv)
  const byModel = new Map<string, { p: OldProduct; s: SurveillanceSpecs }[]>()
  for (const p of surv) {
    const s = specs.get(p.id)!
    byModel.set(s.model, [...(byModel.get(s.model) ?? []), { p, s }])
  }
  for (const [model, group] of byModel) {
    const { s } = group[0]!
    const slug = slugify(`${s.brand} ${model}`)
    plans.push({
      oldIds: group.map((g) => g.p.id),
      slug,
      existing: input.existingSlugs.has(slug),
      category: s.kind === 'camera' ? 'cameras' : s.kind === 'recorder' ? 'recorders' : 'surveillance',
      brand: s.brand,
      sku: model,
      condition: 'new',
      inStock: group.some((g) => g.p.is_available),
      featured: group.some((g) => g.p.featured),
      images: [...new Set(group.flatMap((g) => productImages(g.p, data)))],
      copy: surveillanceCopy(s),
      notes: [...s.notes, ...(group.length > 1 ? [`listed ${group.length} times on the old site (ids ${group.map((g) => g.p.id).join(', ')}); imported once`] : [])],
      strippedLinks: group.reduce((n, g) => n + countLinks(g.p.description, COMPETITOR_HOST) + countLinks(g.p.description_ar, COMPETITOR_HOST), 0),
    })
  }

  // Slugs must be unique within the import. A slug the new site already has is the same product
  // (seeded real stock, or made by an earlier run of this import), so it isn't renamed.
  const seen = new Set<string>()
  for (const plan of plans) {
    let slug = plan.slug
    for (let i = 2; seen.has(slug); i++) slug = `${plan.slug}-${i}`
    if (slug !== plan.slug) plan.notes.push(`slug "${plan.slug}" was taken; using "${slug}"`)
    plan.slug = slug
    seen.add(slug)
  }
  return plans
}

/* ------------------------------------------------------------------ Redirects */

export type RedirectPlan = {
  from: string
  to: { collection: 'products' | 'services' | 'case-studies' | 'posts' | 'pages'; slug: string } | { url: string }
}

export const LOCALES = ['en', 'ar'] as const

/** Old service id → new service slug (titles matched by hand; the new services were rewritten). */
export const SERVICE_SLUGS: Record<number, string> = {
  1: 'cybersecurity',
  3: 'network',
  4: 'help-desk',
  5: 'surveillance',
  6: 'call-center',
  7: 'software-solutions',
  8: 'maintenance',
  9: 'managed-it',
}

/** Old success story id → new case study slug. */
export const CASE_STUDY_SLUGS: Record<number, string> = {
  1: 'rmg',
  3: 'evaco',
  4: 'euronox',
  9: 'canon-medical',
  11: 'holoul-al-bayan',
}

export const PARTNER_POST_ID = 13
export const PARTNER_POST_SLUG = 'official-partner-kaspersky-fortinet-hikvision'
export const SFA_ID = 14
export const SFA_SLUG = 'sfa'

export function planRedirects(products: ProductPlan[]): RedirectPlan[] {
  const out: RedirectPlan[] = []
  for (const l of LOCALES) {
    for (const p of products) for (const id of p.oldIds) out.push({ from: `/${l}/products/details/${id}`, to: { collection: 'products', slug: p.slug } })
    for (const [id, slug] of Object.entries(SERVICE_SLUGS)) out.push({ from: `/${l}/services/details/${id}`, to: { collection: 'services', slug } })
    for (const [id, slug] of Object.entries(CASE_STUDY_SLUGS)) out.push({ from: `/${l}/blogs/details/${id}`, to: { collection: 'case-studies', slug } })
    out.push({ from: `/${l}/blogs/details/${PARTNER_POST_ID}`, to: { collection: 'posts', slug: PARTNER_POST_SLUG } })
    // SFA is imported as a draft: send its old URL to the case studies list until it's published
    // (then point this redirect at the case study in the admin).
    out.push({ from: `/${l}/blogs/details/${SFA_ID}`, to: { url: `/${l}/case-studies` } })
    out.push({ from: `/${l}/blogs`, to: { url: `/${l}/case-studies` } })
    out.push({ from: `/${l}/portfolio`, to: { url: `/${l}/case-studies` } })
  }
  return out
}
