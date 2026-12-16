import type { Facet, FacetOption } from '@/components/catalogue/types'
import type { FilterItem, SortDef } from '@/components/filter/filterable-grid'
import type { Brand, Product, ProductCategory } from '@/payload-types'

import { displaySpec, effectiveTemplate, type SpecDef, type SpecLabels } from './specs'

/**
 * The catalogue's filters (§8.1 F), built from the products themselves so they always match the
 * stock: an option shows only when at least one product has it.
 *
 * - Category: main categories with their subcategories nested under them.
 * - The specs marked "use as a filter" in the products' templates. Choices with a group nest under
 *   it (Intel › Core i5, Core i7).
 * - Brand, condition and availability.
 *
 * An option with children (a main category, a choice group) is a value of its own: every product
 * under it carries its value too, so ticking "Intel" matches every Intel CPU.
 */

export type CatalogueLabels = SpecLabels & {
  category: string
  brand: string
  stock: string
  inStock: string
  condition: string
  conditions: Record<'new' | 'used' | 'refurbished', string>
  sortFeatured: string
  sortNewest: string
  sortPriceAsc: string
  sortPriceDesc: string
  sortName: string
  sort: string
}

const idOf = (v: unknown): number | null =>
  typeof v === 'number' ? v : v && typeof v === 'object' && 'id' in v ? Number((v as { id: number }).id) : null

/** Spec filter keys are prefixed so they never clash with the fixed filters in the URL. */
export const specParam = (key: string) => `spec-${key}`
/** The value of a choice group ("Intel") in the URL. */
const groupValue = (group: string) =>
  `group-${group
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')}`

/** Category lookups shared by the filters and the catalogue cards. */
export function categoryHelpers(categories: ProductCategory[]) {
  const byId = new Map(categories.map((c) => [c.id, c]))
  const parentOf = (c: ProductCategory) => {
    const pid = idOf(c.parent)
    return pid ? byId.get(pid) : undefined
  }
  const mainOf = (c: ProductCategory | undefined) => (c ? (parentOf(c) ?? c) : undefined)
  const templateOf = (c: ProductCategory | undefined): SpecDef[] =>
    c ? effectiveTemplate({ ...c, parent: parentOf(c) ?? null }) : []
  const catOf = (p: Product) => byId.get(idOf(p.category) ?? -1)
  return { byId, parentOf, mainOf, templateOf, catOf }
}

/** The model year spec if the product has one, else the year it was added: the "newest" order. */
const yearOf = (p: Product) => {
  const y = Number(p.specs?.find((r) => r.key === 'year')?.value)
  return Number.isFinite(y) && y > 1900 ? y : new Date(p.createdAt).getFullYear()
}

export function buildCatalogue(
  products: Product[],
  categories: ProductCategory[],
  labels: CatalogueLabels,
  locale: string,
): { facets: Facet[]; sort: SortDef; items: FilterItem[]; products: Product[] } {
  const { mainOf, templateOf, catOf } = categoryHelpers(categories)
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' })

  // Products of hidden categories are not readable by the public anyway; keep the list consistent.
  const list = products.filter((p) => catOf(p))
  // Default order: featured first, then the editors' order (already the query's sort).
  list.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)))

  /* ---- Tags per product, collecting the values in use as we go */
  const usedCats = new Set<number>()
  const brands = new Map<string, string>()
  const conditions = new Set<string>()
  let outOfStock = false
  // Spec filters: per key, its definition and the values in use (shown label).
  const specs = new Map<string, { def: SpecDef; values: Map<string, string> }>()

  const items: FilterItem[] = list.map((p) => {
    const cat = catOf(p)!
    const main = mainOf(cat)!
    usedCats.add(cat.id)
    usedCats.add(main.id)
    const brand = p.brand && typeof p.brand === 'object' ? (p.brand as Brand) : null
    if (brand) brands.set(brand.slug, brand.name)
    const condition = p.condition ?? 'new'
    conditions.add(condition)
    if (p.inStock === false) outOfStock = true

    const template = templateOf(cat)
    const specTags: Record<string, string[]> = {}
    for (const row of p.specs ?? []) {
      const value = (row.value ?? '').trim()
      const def = row.key ? template.find((d) => d.key === row.key && d.filterable) : undefined
      if (!def || !value) continue
      const entry = specs.get(def.key) ?? { def, values: new Map() }
      entry.values.set(value, displaySpec(row, template, labels)?.value ?? value)
      specs.set(def.key, entry)
      const group = def.options?.find((o) => o.value === value)?.group?.trim()
      specTags[specParam(def.key)] = group ? [value, groupValue(group)] : [value]
    }
    const specText = (p.specs ?? [])
      .map((row) => displaySpec(row, template, labels))
      .filter(Boolean)
      .map((s) => `${s!.label} ${s!.value}`)

    return {
      key: String(p.id),
      tags: {
        category: cat === main ? [main.slug] : [main.slug, cat.slug],
        brand: brand ? [brand.slug] : [],
        condition: [condition],
        stock: p.inStock === false ? [] : ['in-stock'],
        ...specTags,
      },
      text: [p.title, brand?.name, p.sku, cat.title, main.title, p.summary, p.bestFor, ...specText]
        .filter(Boolean)
        .join(' '),
      sort: {
        featured: p.featured ? 0 : 1,
        newest: `${yearOf(p)}-${p.createdAt}`,
        // 0 means "Ask for price" (as the cards show it): listed after the priced products.
        'price-asc': p.priceEgp || null,
        'price-desc': p.priceEgp || null,
        name: p.title,
      },
    }
  })

  /* ---- Facets */
  const facets: Facet[] = []

  // Categories in the editors' order (the query's sort), subcategories under their main category.
  const categoryOptions: FacetOption[] = []
  for (const main of categories.filter((c) => !idOf(c.parent) && usedCats.has(c.id))) {
    categoryOptions.push({ value: main.slug, label: main.title })
    for (const sub of categories.filter((c) => idOf(c.parent) === main.id && usedCats.has(c.id))) {
      categoryOptions.push({ value: sub.slug, label: sub.title, parent: main.slug })
    }
  }
  if (categoryOptions.length) facets.push({ name: 'category', label: labels.category, options: categoryOptions })

  for (const [key, { def, values }] of specs) {
    let options: FacetOption[]
    if (def.type === 'choice' && def.options?.length) {
      // Template order; a group's heading comes before its first choice in use.
      options = []
      const groups = new Set<string>()
      for (const o of def.options) {
        if (!values.has(o.value)) continue
        const group = o.group?.trim()
        if (group && !groups.has(group)) {
          groups.add(group)
          options.push({ value: groupValue(group), label: group })
        }
        options.push({ value: o.value, label: o.label, ...(group ? { parent: groupValue(group) } : {}) })
      }
    } else {
      options = [...values.entries()]
        .sort(([a], [b]) => collator.compare(a, b))
        .map(([value, label]) => ({ value, label }))
    }
    facets.push({ name: specParam(key), label: def.label, options })
  }

  if (brands.size) {
    facets.push({
      name: 'brand',
      label: labels.brand,
      options: [...brands.entries()]
        .sort(([, a], [, b]) => collator.compare(a, b))
        .map(([value, label]) => ({ value, label })),
    })
  }
  facets.push({
    name: 'condition',
    label: labels.condition,
    options: (['new', 'used', 'refurbished'] as const)
      .filter((c) => conditions.has(c))
      .map((value) => ({ value, label: labels.conditions[value] })),
  })
  // Availability only matters once something is on order.
  if (outOfStock) {
    facets.push({ name: 'stock', label: labels.stock, options: [{ value: 'in-stock', label: labels.inStock }] })
  }

  const sort: SortDef = {
    label: labels.sort,
    options: [
      { value: 'price-asc', label: labels.sortPriceAsc },
      { value: 'price-desc', label: labels.sortPriceDesc, dir: 'desc' },
      { value: 'newest', label: labels.sortNewest, dir: 'desc' },
      { value: 'name', label: labels.sortName },
      { value: 'featured', label: labels.sortFeatured },
    ],
  }

  return { facets, sort, items, products: list }
}
