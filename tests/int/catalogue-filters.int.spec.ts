import { describe, expect, it } from 'vitest'

import { buildCatalogue, type CatalogueLabels } from '@/lib/catalogue/filters'
import type { Product, ProductCategory } from '@/payload-types'

/** §8.1 F: filters, sort keys and tags built for the product list. No database needed. */
const labels = new Proxy({} as CatalogueLabels, {
  get: (_, k) => (k === 'yes' ? 'Yes' : k === 'no' ? 'No' : String(k)),
})

const cat = (id: number, slug: string, parent: number | null, specTemplate: ProductCategory['specTemplate'] = []) =>
  ({ id, slug, title: slug, parent, specTemplate }) as ProductCategory

const categories = [
  cat(1, 'networking', null, [
    { key: 'management', label: 'Management', type: 'choice', filterable: true, options: [{ value: 'cloud', label: 'Web & cloud' }] },
  ]),
  cat(2, 'switches', 1, [
    { key: 'ports', label: 'Ports', type: 'number', filterable: true },
    { key: 'uplinks', label: 'Uplinks', type: 'text' },
  ]),
  cat(3, 'wireless', 1),
  cat(4, 'software', null),
]

let n = 0
const product = (p: Partial<Product>) =>
  ({
    id: ++n,
    title: `P${n}`,
    summary: '',
    createdAt: `2026-12-0${n}T00:00:00Z`,
    specs: [],
    ...p,
  }) as Product

const products = [
  product({ category: 2, brand: { id: 1, slug: 'grandstream', name: 'Grandstream' } as never, specs: [{ key: 'management', value: 'cloud' }, { key: 'ports', value: '24' }, { key: 'uplinks', value: '4 × SFP' }], priceEgp: 9000 }),
  product({ category: 2, brand: { id: 2, slug: 'tp-link', name: 'TP-Link' } as never, specs: [{ key: 'ports', value: '8' }], inStock: false }),
  product({ category: 3, specs: [{ key: 'management', value: 'cloud' }], featured: true }),
  product({ category: 4, title: 'أجهزة', priceEgp: 100 }),
  product({ category: 99 }), // category not readable (hidden): left out
]

const { filters, items, sort } = buildCatalogue(products, categories, labels, 'en')
const byName = Object.fromEntries(filters.map((f) => [f.name, f]))

describe('buildCatalogue', () => {
  it('leaves out products whose category is hidden and puts featured first', () => {
    expect(items.map((i) => i.key)).toEqual(['3', '1', '2', '4'])
  })

  it('offers subcategories only under their main category', () => {
    expect(byName.sub.showWhen).toEqual({ name: 'category', values: ['networking'] })
    expect(byName.sub.options).toEqual([
      { value: 'switches', label: 'switches', when: 'networking' },
      { value: 'wireless', label: 'wireless', when: 'networking' },
    ])
  })

  it('builds spec filters from "use as a filter" specs with the values in use', () => {
    expect(byName['spec-ports'].options).toEqual([
      { value: '8', label: '8' },
      { value: '24', label: '24' },
    ])
    expect(byName['spec-management'].options).toEqual([{ value: 'cloud', label: 'Web & cloud' }])
    expect(byName['spec-ports'].showWhen).toEqual({ name: 'category', values: ['networking'] })
    expect(byName['spec-uplinks']).toBeUndefined() // not filterable
  })

  it('tags products for category, subcategory, brand, stock and specs', () => {
    const switch24 = items.find((i) => i.key === '1')!
    expect(switch24.tags).toMatchObject({
      category: ['networking'],
      sub: ['switches'],
      brand: ['grandstream'],
      stock: ['in-stock'],
      'spec-ports': ['24'],
      'spec-management': ['cloud'],
    })
    expect(items.find((i) => i.key === '2')!.tags.stock).toEqual([])
    expect(switch24.text).toContain('Management Web & cloud')
  })

  it('has brand options and sort keys', () => {
    expect(byName.brand.options.map((o) => o.value)).toEqual(['grandstream', 'tp-link'])
    expect(sort.options.map((o) => o.value)).toEqual(['featured', 'newest', 'price-asc', 'price-desc', 'name'])
    expect(items.find((i) => i.key === '4')!.sort).toMatchObject({ 'price-asc': 100, name: 'أجهزة' })
    expect(items.find((i) => i.key === '2')!.sort?.['price-asc']).toBeNull()
  })
})
