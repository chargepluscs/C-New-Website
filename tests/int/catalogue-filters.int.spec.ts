import { describe, expect, it } from 'vitest'

import { buildCatalogue, type CatalogueLabels } from '@/lib/catalogue/filters'
import type { Product, ProductCategory } from '@/payload-types'

/** §8.1 F: nested filters, sort keys and tags built for the product list. No database needed. */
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
  cat(5, 'laptops', null, [
    {
      key: 'cpu',
      label: 'CPU',
      type: 'choice',
      filterable: true,
      options: [
        { value: 'core-i5', label: 'Core i5', group: 'Intel' },
        { value: 'core-i7', label: 'Core i7', group: 'Intel' },
        { value: 'ryzen-5', label: 'Ryzen 5', group: 'AMD' },
        { value: 'other', label: 'Other' },
      ],
    },
  ]),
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
  product({ category: 5, specs: [{ key: 'cpu', value: 'core-i7' }], condition: 'used' }),
  product({ category: 5, specs: [{ key: 'cpu', value: 'other' }], condition: 'used' }),
]

const { facets, items, sort } = buildCatalogue(products, categories, labels, 'en')
const byName = Object.fromEntries(facets.map((f) => [f.name, f]))

describe('buildCatalogue', () => {
  it('leaves out products whose category is hidden and puts featured first', () => {
    expect(items.map((i) => i.key)).toEqual(['3', '1', '2', '4', '6', '7'])
  })

  it('nests subcategories under their main category, only those with products', () => {
    expect(byName.category.options).toEqual([
      { value: 'networking', label: 'networking' },
      { value: 'switches', label: 'switches', parent: 'networking' },
      { value: 'wireless', label: 'wireless', parent: 'networking' },
      { value: 'software', label: 'software' },
      { value: 'laptops', label: 'laptops' },
    ])
  })

  it('builds spec filters from "use as a filter" specs with the values in use', () => {
    expect(byName['spec-ports'].options).toEqual([
      { value: '8', label: '8' },
      { value: '24', label: '24' },
    ])
    expect(byName['spec-management'].options).toEqual([{ value: 'cloud', label: 'Web & cloud' }])
    expect(byName['spec-uplinks']).toBeUndefined() // not filterable
  })

  it('nests grouped choices under their group, only groups and choices in use', () => {
    expect(byName['spec-cpu'].options).toEqual([
      { value: 'group-intel', label: 'Intel' },
      { value: 'core-i7', label: 'Core i7', parent: 'group-intel' },
      { value: 'other', label: 'Other' },
    ])
    expect(items.find((i) => i.key === '6')!.tags['spec-cpu']).toEqual(['core-i7', 'group-intel'])
    expect(items.find((i) => i.key === '7')!.tags['spec-cpu']).toEqual(['other'])
  })

  it('tags products for category (main and sub), brand, condition, stock and specs', () => {
    const switch24 = items.find((i) => i.key === '1')!
    expect(switch24.tags).toMatchObject({
      category: ['networking', 'switches'],
      brand: ['grandstream'],
      condition: ['new'],
      stock: ['in-stock'],
      'spec-ports': ['24'],
      'spec-management': ['cloud'],
    })
    expect(items.find((i) => i.key === '2')!.tags.stock).toEqual([])
    expect(switch24.text).toContain('Management Web & cloud')
  })

  it('offers condition values in use, availability once something is on order, brands and sort keys', () => {
    expect(byName.condition.options.map((o) => o.value)).toEqual(['new', 'used'])
    expect(byName.stock.options.map((o) => o.value)).toEqual(['in-stock'])
    expect(byName.brand.options.map((o) => o.value)).toEqual(['grandstream', 'tp-link'])
    expect(sort.options.map((o) => o.value)).toEqual(['price-asc', 'price-desc', 'newest', 'name', 'featured'])
    expect(items.find((i) => i.key === '4')!.sort).toMatchObject({ 'price-asc': 100, name: 'أجهزة' })
    expect(items.find((i) => i.key === '2')!.sort?.['price-asc']).toBeNull()
  })
})
