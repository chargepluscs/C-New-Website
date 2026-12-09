import {
  APIError,
  type Access,
  type CollectionBeforeChangeHook,
  type CollectionBeforeDeleteHook,
  type CollectionAfterChangeHook,
  type Payload,
  ValidationError,
  type Where,
} from 'payload'

import { hasRole } from '@/access'
import { effectiveTemplate, fillSpecRows, normalizeSpecValue } from '@/lib/catalogue/specs'
import type { Product, ProductCategory } from '@/payload-types'

/**
 * Catalogue rules (§8.1 E), enforced on every save whatever the source (admin, API, seed):
 * one level of subcategories, no self-parent, no deleting a category that still has products or
 * subcategories, spec rows filled from the category's template and required specs filled in,
 * hidden categories hiding their products from the public.
 */

/** The save's language ('all' is never used for saves here, but the type allows it). */
const saveLocale = (l: string | undefined): 'en' | 'ar' => (l === 'ar' ? 'ar' : 'en')

const relId = (v: unknown): number | null =>
  typeof v === 'number' ? v : v && typeof v === 'object' && 'id' in v ? Number((v as { id: number }).id) : null

/* ------------------------------------------------------------------ Categories */

export const categoryRules: CollectionBeforeChangeHook<ProductCategory> = async ({
  data,
  originalDoc,
  req,
}) => {
  const id = originalDoc?.id
  const parentId = relId(data.parent !== undefined ? data.parent : originalDoc?.parent)
  const fail = (path: string, message: string) => {
    throw new ValidationError({ collection: 'product-categories', errors: [{ path, message }] })
  }

  let parentTitle: string | null = null
  if (parentId) {
    if (id && parentId === id) fail('parent', 'A category cannot be its own parent.')
    const parent = await req.payload.findByID({
      collection: 'product-categories',
      id: parentId,
      depth: 0,
      locale: saveLocale(req.locale),
      req,
    })
    if (parent.parent) {
      fail('parent', `"${parent.title}" is already a subcategory. Subcategories can only be one level deep.`)
    }
    if (id) {
      const children = await req.payload.count({
        collection: 'product-categories',
        where: { parent: { equals: id } },
        req,
      })
      if (children.totalDocs) {
        fail('parent', 'This category has subcategories, so it cannot become a subcategory itself. Move them first.')
      }
    }
    parentTitle = parent.title
  }

  // Shown in pickers and lists: "Networking › Switches".
  const title = data.title ?? originalDoc?.title ?? ''
  data.fullTitle = parentTitle ? `${parentTitle} › ${title}` : title
  return data
}

/** A renamed parent renames its subcategories' "Networking › …" titles. */
export const categoryRenameChildren: CollectionAfterChangeHook<ProductCategory> = async ({
  doc,
  previousDoc,
  req,
}) => {
  if (doc.parent || doc.title === previousDoc?.title) return doc
  const { docs } = await req.payload.find({
    collection: 'product-categories',
    where: { parent: { equals: doc.id } },
    depth: 0,
    limit: 100,
    req,
  })
  for (const child of docs) {
    await req.payload.update({
      collection: 'product-categories',
      id: child.id,
      data: { fullTitle: `${doc.title} › ${child.title}` },
      locale: saveLocale(req.locale),
      req,
    })
  }
  return doc
}

export const categoryDeleteGuard: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const [products, children] = await Promise.all([
    req.payload.count({ collection: 'products', where: { category: { equals: id } }, req }),
    req.payload.count({ collection: 'product-categories', where: { parent: { equals: id } }, req }),
  ])
  const parts = [
    products.totalDocs ? `${products.totalDocs} product${products.totalDocs === 1 ? '' : 's'}` : '',
    children.totalDocs ? `${children.totalDocs} subcategor${children.totalDocs === 1 ? 'y' : 'ies'}` : '',
  ].filter(Boolean)
  if (parts.length) {
    throw new APIError(
      `This category still has ${parts.join(' and ')}. Move them to another category first, then delete it.`,
      400,
      null,
      true,
    )
  }
}

/* ------------------------------------------------------------------ Products */

export const productSpecRules: CollectionBeforeChangeHook<Product> = async ({ data, originalDoc, req }) => {
  const categoryId = relId(data.category ?? originalDoc?.category)
  if (!categoryId) return data
  const category = await req.payload.findByID({
    collection: 'product-categories',
    id: categoryId,
    depth: 1,
    locale: saveLocale(req.locale),
    req,
  })
  const template = effectiveTemplate(category)
  const rows = fillSpecRows(template, data.specs ?? originalDoc?.specs)

  const errors: { path: string; message: string }[] = []
  // Required specs are checked in the default language; Arabic falls back to it when empty.
  const checkRequired = saveLocale(req.locale) === 'en'
  rows.forEach((row, i) => {
    const def = row.key ? template.find((d) => d.key === row.key) : undefined
    if (!def) return
    const result = normalizeSpecValue(def, row.value ?? '')
    if ('error' in result) errors.push({ path: `specs.${i}.value`, message: result.error })
    else row.value = result.value
    if (checkRequired && def.required && !row.value) {
      errors.push({ path: `specs.${i}.value`, message: `"${def.label}" is required for ${category.fullTitle ?? category.title}.` })
    }
  })
  if (errors.length) throw new ValidationError({ collection: 'products', errors })
  data.specs = rows
  return data
}

/* ------------------------------------------------------------------ Hidden categories */

/** Categories hidden from the site: switched off, or under a switched-off parent. */
export async function hiddenCategoryIds(payload: Payload): Promise<number[]> {
  const off = await payload.find({
    collection: 'product-categories',
    where: { showOnSite: { equals: false } },
    depth: 0,
    limit: 1000,
    pagination: false,
    overrideAccess: true,
    select: { title: true },
  })
  const ids = off.docs.map((d) => d.id)
  if (!ids.length) return []
  const children = await payload.find({
    collection: 'product-categories',
    where: { parent: { in: ids } },
    depth: 0,
    limit: 1000,
    pagination: false,
    overrideAccess: true,
    select: { title: true },
  })
  return [...ids, ...children.docs.map((d) => d.id)]
}

const staff = (user: unknown) => hasRole(user as never, 'admin', 'editor')

/** Public: visible categories only. Staff: everything. */
export const readVisibleCategories: Access = async ({ req }) => {
  if (staff(req.user)) return true
  const hidden = await hiddenCategoryIds(req.payload)
  return hidden.length ? ({ id: { not_in: hidden } } as Where) : true
}

/** Public: products of visible categories only. Staff: everything. */
export const readVisibleProducts: Access = async ({ req }) => {
  if (staff(req.user)) return true
  const hidden = await hiddenCategoryIds(req.payload)
  return hidden.length ? ({ category: { not_in: hidden } } as Where) : true
}
