import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import sitemap from '@/app/sitemap'
import { displaySpec, effectiveTemplate, normalizeSpecValue } from '@/lib/catalogue/specs'
import config from '@/payload.config'
import type { Product, ProductCategory } from '@/payload-types'

/**
 * §8.1 E catalogue rules (src/hooks/catalogue.ts), each through the Local API as the admin would
 * hit it: nesting, self-parent, delete guards, spec templates, required specs, hidden categories.
 * Everything is created under a "cat-int-" prefix and removed afterwards.
 */
let payload: Payload
const ctx = { disableRevalidate: true }
const made: { products: number[]; categories: number[]; brands: number[] } = {
  products: [],
  categories: [],
  brands: [],
}
const tag = `cat-int-${Date.now().toString(36)}`

const category = async (data: Record<string, unknown>) => {
  const doc = (await payload.create({
    collection: 'product-categories',
    locale: 'en',
    data: { title: 'Test', ...data } as never,
    context: ctx,
  })) as ProductCategory
  made.categories.push(doc.id)
  return doc
}

const product = async (data: Record<string, unknown>) => {
  const doc = (await payload.create({
    collection: 'products',
    locale: 'en',
    data: { title: 'Test product', summary: 'Test', ...data } as never,
    context: ctx,
  })) as Product
  made.products.push(doc.id)
  return doc
}

const errorText = async (p: Promise<unknown>) => {
  try {
    await p
  } catch (e) {
    const err = e as { message: string; data?: { errors?: { path: string; message: string }[] } }
    return [err.message, ...(err.data?.errors ?? []).map((x) => `${x.path}: ${x.message}`)].join(' | ')
  }
  throw new Error('expected the operation to fail')
}

let main: ProductCategory
let sub: ProductCategory

beforeAll(async () => {
  payload = await getPayload({ config: await config })
  main = await category({
    title: 'Int networking',
    slug: `${tag}-main`,
    specTemplate: [
      {
        key: 'management',
        label: 'Management',
        type: 'choice',
        options: [
          { value: 'cloud', label: 'Web & cloud' },
          { value: 'none', label: 'Unmanaged' },
        ],
      },
    ],
  })
  sub = await category({
    title: 'Int switches',
    slug: `${tag}-sub`,
    parent: main.id,
    specTemplate: [
      { key: 'ports', label: 'Ports', type: 'number', required: true, filterable: true },
      { key: 'poe', label: 'PoE', type: 'boolean' },
    ],
  })
})

afterAll(async () => {
  for (const id of made.products) await payload.delete({ collection: 'products', id, context: ctx }).catch(() => {})
  // Subcategories first: a category with subcategories can't be deleted.
  for (const id of [...made.categories].reverse()) {
    await payload.delete({ collection: 'product-categories', id, context: ctx }).catch(() => {})
  }
  for (const id of made.brands) await payload.delete({ collection: 'brands', id, context: ctx }).catch(() => {})
})

describe('Category nesting', () => {
  it('builds the "Main › Sub" title', () => {
    expect(sub.fullTitle).toBe('Int networking › Int switches')
    expect(main.fullTitle).toBe('Int networking')
  })

  it('refuses a subcategory under a subcategory', async () => {
    expect(await errorText(category({ title: 'Too deep', slug: `${tag}-deep`, parent: sub.id }))).toMatch(
      /one level deep/,
    )
  })

  it('refuses a category as its own parent', async () => {
    expect(
      await errorText(payload.update({ collection: 'product-categories', id: main.id, data: { parent: main.id }, context: ctx })),
    ).toMatch(/own parent/)
  })

  it('refuses to make a category with subcategories a subcategory', async () => {
    const other = await category({ title: 'Other main', slug: `${tag}-other` })
    expect(
      await errorText(payload.update({ collection: 'product-categories', id: main.id, data: { parent: other.id }, context: ctx })),
    ).toMatch(/has subcategories/)
  })

  it('renames subcategory titles when the main category is renamed', async () => {
    await payload.update({ collection: 'product-categories', id: main.id, locale: 'en', data: { title: 'Int network' }, context: ctx })
    const after = await payload.findByID({ collection: 'product-categories', id: sub.id, locale: 'en' })
    expect(after.fullTitle).toBe('Int network › Int switches')
    await payload.update({ collection: 'product-categories', id: main.id, locale: 'en', data: { title: 'Int networking' }, context: ctx })
  })
})

describe('Spec templates on products', () => {
  it('fills rows from the parent and own template, normalizes values, keeps extra rows', async () => {
    const p = await product({
      slug: `${tag}-switch`,
      category: sub.id,
      specs: [
        { key: 'ports', value: '٢٤' }, // Arabic-Indic digits
        { key: 'poe', value: 'نعم' },
        { label: 'Colour', value: 'Black' },
      ],
    })
    expect(p.specs?.map((r) => [r.key ?? null, r.value])).toEqual([
      ['management', ''],
      ['ports', '24'],
      ['poe', 'yes'],
      [null, 'Black'],
    ])
    expect(p.specs?.[1].label).toBe('Ports')
  })

  it('requires the required specs', async () => {
    expect(await errorText(product({ slug: `${tag}-noports`, category: sub.id, specs: [] }))).toMatch(
      /"Ports" is required/,
    )
  })

  it('rejects values of the wrong type', async () => {
    const text = await errorText(
      product({ slug: `${tag}-bad`, category: sub.id, specs: [{ key: 'ports', value: 'many' }, { key: 'management', value: 'maybe' }] }),
    )
    expect(text).toMatch(/"Ports" must be a number/)
    expect(text).toMatch(/"Management" must be one of: Web & cloud, Unmanaged/)
  })

  it('moving a product to another category keeps filled specs it no longer has as extra rows', async () => {
    const p = await product({ slug: `${tag}-move`, category: sub.id, specs: [{ key: 'ports', value: '8' }] })
    const other = await category({ title: 'Int misc', slug: `${tag}-misc` })
    const moved = await payload.update({ collection: 'products', id: p.id, data: { category: other.id }, context: ctx })
    expect(moved.specs?.map((r) => [r.key ?? null, r.label, r.value])).toEqual([[null, 'Ports', '8']])
  })

  it('shows template labels, units and choice names on the site', () => {
    const template = effectiveTemplate({ ...sub, parent: main })
    const labels = { yes: 'Yes', no: 'No' }
    expect(displaySpec({ key: 'poe', value: 'yes' }, template, labels)).toEqual({ label: 'PoE', value: 'Yes' })
    expect(displaySpec({ key: 'management', value: 'cloud' }, template, labels)).toEqual({
      label: 'Management',
      value: 'Web & cloud',
    })
    expect(displaySpec({ key: 'management', value: '' }, template, labels)).toBeNull()
    expect(normalizeSpecValue({ key: 'x', label: 'X', type: 'number' }, '1,000.5')).toEqual({ value: '1000.5' })
  })
})

describe('Deleting categories', () => {
  it('refuses while the category has products or subcategories, then allows it', async () => {
    const c = await category({ title: 'Int del', slug: `${tag}-del` })
    const child = await category({ title: 'Int del child', slug: `${tag}-del-child`, parent: c.id })
    const p = await product({ slug: `${tag}-del-p`, category: c.id })

    expect(await errorText(payload.delete({ collection: 'product-categories', id: c.id, context: ctx }))).toMatch(
      /still has 1 product and 1 subcategory/,
    )
    await payload.delete({ collection: 'products', id: p.id, context: ctx })
    await payload.delete({ collection: 'product-categories', id: child.id, context: ctx })
    await payload.delete({ collection: 'product-categories', id: c.id, context: ctx })
    expect(await payload.count({ collection: 'product-categories', where: { id: { equals: c.id } } })).toEqual({ totalDocs: 0 })
  })
})

describe('Hidden categories', () => {
  it('hide the category, its subcategories and their products from the public, not from staff', async () => {
    const p = await product({
      slug: `${tag}-hidden-p`,
      category: sub.id,
      isPlaceholder: false,
      specs: [{ key: 'ports', value: '16' }],
    })
    const publicIds = async () => {
      const [cats, prods] = await Promise.all([
        payload.find({ collection: 'product-categories', overrideAccess: false, pagination: false, depth: 0 }),
        payload.find({ collection: 'products', overrideAccess: false, pagination: false, depth: 0 }),
      ])
      return { cats: cats.docs.map((d) => d.id), prods: prods.docs.map((d) => d.id) }
    }

    let seen = await publicIds()
    expect(seen.cats).toEqual(expect.arrayContaining([main.id, sub.id]))
    expect(seen.prods).toContain(p.id)
    await payload.update({ collection: 'product-categories', id: main.id, data: { isPlaceholder: false }, context: ctx })
    expect((await sitemap()).map((e) => e.url).some((u) => u.endsWith(`/products/category/${tag}-main`))).toBe(true)

    await payload.update({ collection: 'product-categories', id: main.id, data: { showOnSite: false }, context: ctx })
    seen = await publicIds()
    expect(seen.cats).not.toContain(main.id)
    expect(seen.cats).not.toContain(sub.id)
    expect(seen.prods).not.toContain(p.id)
    const urls = (await sitemap()).map((e) => e.url)
    expect(
      urls.filter((u) => [`/category/${tag}-main`, `/category/${tag}-sub`, `/products/${tag}-hidden-p`].some((x) => u.endsWith(x))),
    ).toEqual([])

    // Staff (and the Local API default) still see everything.
    expect((await payload.findByID({ collection: 'products', id: p.id })).id).toBe(p.id)

    await payload.update({ collection: 'product-categories', id: main.id, data: { showOnSite: true }, context: ctx })
    expect((await publicIds()).prods).toContain(p.id)
  })
})

describe('Brands', () => {
  it('are unique by name', async () => {
    const b = await payload.create({ collection: 'brands', data: { name: `${tag}-Brand`, slug: `${tag}-brand` }, context: ctx })
    made.brands.push(b.id)
    expect(await errorText(payload.create({ collection: 'brands', data: { name: `${tag}-Brand`, slug: `${tag}-brand-2` }, context: ctx }))).toMatch(
      /name/i,
    )
  })
})
