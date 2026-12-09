import type { FilterDef, FilterItem, SortDef } from '@/components/filter/filterable-grid'
import type { Brand, Product, ProductCategory } from '@/payload-types'

import { displaySpec, effectiveTemplate, type SpecDef, type SpecLabels } from './specs'

/**
 * Builds the product list's filters, sort options and per-product tags (§8.1 F): main category,
 * subcategory (options follow the chosen category), brand, availability, and the specs marked
 * "use as a filter" in the chosen category's template (its subcategories' too). Spec filter
 * options are the values products actually have, so no filter leads to an empty list.
 */

export type CatalogueLabels = SpecLabels & {
  category: string
  allCategories: string
  subcategory: string
  allSubcategories: string
  brand: string
  allBrands: string
  stock: string
  anyStock: string
  inStock: string
  anyValue: string
  sort: string
  sortFeatured: string
  sortNewest: string
  sortPriceAsc: string
  sortPriceDesc: string
  sortName: string
}

const idOf = (v: unknown): number | null =>
  typeof v === 'number' ? v : v && typeof v === 'object' && 'id' in v ? Number((v as { id: number }).id) : null

/** Spec filter keys are prefixed so they never clash with the fixed filters in the URL. */
export const specParam = (key: string) => `spec-${key}`

export function buildCatalogue(
  products: Product[],
  categories: ProductCategory[],
  labels: CatalogueLabels,
  locale: string,
): { filters: FilterDef[]; sort: SortDef; items: FilterItem[]; products: Product[] } {
  const byId = new Map(categories.map((c) => [c.id, c]))
  const parentOf = (c: ProductCategory) => {
    const pid = idOf(c.parent)
    return pid ? byId.get(pid) : undefined
  }
  const mainOf = (c: ProductCategory | undefined) => (c ? (parentOf(c) ?? c) : undefined)
  const templateOf = (c: ProductCategory | undefined): SpecDef[] =>
    c ? effectiveTemplate({ ...c, parent: parentOf(c) ?? null }) : []
  const catOf = (p: Product) => byId.get(idOf(p.category) ?? -1)

  // Products of hidden categories are not readable by the public anyway; keep the list consistent.
  const list = products.filter((p) => catOf(p))
  // Default order: featured first, then the editors' order (already the query's sort).
  list.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)))

  const mains = categories.filter((c) => !idOf(c.parent))
  const subs = categories.filter((c) => idOf(c.parent))
  const mainsWithSubs = mains.filter((m) => subs.some((s) => idOf(s.parent) === m.id))

  const brands = new Map<string, string>()
  for (const p of list) {
    const b = p.brand && typeof p.brand === 'object' ? (p.brand as Brand) : null
    if (b) brands.set(b.slug, b.name)
  }

  // Spec filters: per key, the main categories where it is filterable and the values in use.
  const specFilters = new Map<string, { label: string; mains: Set<string>; values: Map<string, string> }>()
  for (const p of list) {
    const cat = catOf(p)
    const main = mainOf(cat)
    if (!main) continue
    const template = templateOf(cat)
    for (const row of p.specs ?? []) {
      const def = row.key ? template.find((d) => d.key === row.key && d.filterable) : undefined
      const value = (row.value ?? '').trim()
      if (!def || !value) continue
      const shown = displaySpec(row, template, labels)
      const entry = specFilters.get(def.key) ?? { label: def.label, mains: new Set(), values: new Map() }
      entry.mains.add(main.slug)
      entry.values.set(value, shown?.value ?? value)
      specFilters.set(def.key, entry)
    }
  }
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' })

  const filters: FilterDef[] = [
    {
      name: 'category',
      label: labels.category,
      allLabel: labels.allCategories,
      options: mains.map((c) => ({ value: c.slug, label: c.title })),
    },
    ...(mainsWithSubs.length
      ? [
          {
            name: 'sub',
            label: labels.subcategory,
            allLabel: labels.allSubcategories,
            showWhen: { name: 'category', values: mainsWithSubs.map((m) => m.slug) },
            options: subs.map((s) => ({ value: s.slug, label: s.title, when: parentOf(s)?.slug })),
          } satisfies FilterDef,
        ]
      : []),
    ...[...specFilters.entries()].map(
      ([key, f]): FilterDef => ({
        name: specParam(key),
        label: f.label,
        allLabel: labels.anyValue,
        showWhen: { name: 'category', values: [...f.mains] },
        options: [...f.values.entries()]
          .sort(([a], [b]) => collator.compare(a, b))
          .map(([value, label]) => ({ value, label })),
      }),
    ),
    ...(brands.size > 1
      ? [
          {
            name: 'brand',
            label: labels.brand,
            allLabel: labels.allBrands,
            options: [...brands.entries()]
              .sort(([, a], [, b]) => collator.compare(a, b))
              .map(([value, label]) => ({ value, label })),
          },
        ]
      : []),
    {
      name: 'stock',
      label: labels.stock,
      allLabel: labels.anyStock,
      options: [{ value: 'in-stock', label: labels.inStock }],
    },
  ]

  const sort: SortDef = {
    label: labels.sort,
    options: [
      { value: 'featured', label: labels.sortFeatured },
      { value: 'newest', label: labels.sortNewest, dir: 'desc' },
      { value: 'price-asc', label: labels.sortPriceAsc },
      { value: 'price-desc', label: labels.sortPriceDesc, dir: 'desc' },
      { value: 'name', label: labels.sortName },
    ],
  }

  const items: FilterItem[] = list.map((p) => {
    const cat = catOf(p)
    const main = mainOf(cat)
    const brand = p.brand && typeof p.brand === 'object' ? (p.brand as Brand) : null
    const template = templateOf(cat)
    const specTags: Record<string, string[]> = {}
    for (const row of p.specs ?? []) {
      if (row.key && (row.value ?? '').trim()) specTags[specParam(row.key)] = [row.value!.trim()]
    }
    const specText = (p.specs ?? [])
      .map((row) => displaySpec(row, template, labels))
      .filter(Boolean)
      .map((s) => `${s!.label} ${s!.value}`)
    return {
      key: String(p.id),
      tags: {
        category: main ? [main.slug] : [],
        sub: cat && cat !== main ? [cat.slug] : [],
        brand: brand ? [brand.slug] : [],
        stock: p.inStock === false ? [] : ['in-stock'],
        ...specTags,
      },
      text: [p.title, brand?.name, p.sku, cat?.title, main?.title, p.summary, ...specText]
        .filter(Boolean)
        .join(' '),
      sort: {
        newest: p.createdAt,
        'price-asc': p.priceEgp ?? null,
        'price-desc': p.priceEgp ?? null,
        name: p.title,
      },
    }
  })

  return { filters, sort, items, products: list }
}
