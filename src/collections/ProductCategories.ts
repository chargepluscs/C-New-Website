import type { Where } from 'payload'

import { contentAccess } from '../access'
import { iconField } from '../fields'
import {
  categoryDeleteGuard,
  categoryRenameChildren,
  categoryRules,
  readVisibleCategories,
} from '../hooks/catalogue'
import { revalidateHooks } from '../hooks/revalidate'
import { contentCollection } from './_shared'

/**
 * Product categories (§8.1 E): one level of subcategories (Networking → Switches), a cover image,
 * a "show on site" switch and a spec template that products of the category must follow.
 * Rules live in src/hooks/catalogue.ts.
 */
export const ProductCategories = contentCollection({
  slug: 'product-categories',
  singular: 'Product category',
  plural: 'Product categories',
  group: 'Catalogue',
  columns: ['fullTitle', 'products', 'subcategories', 'showOnSite', 'order', 'isPlaceholder'],
  extra: {
    admin: {
      useAsTitle: 'fullTitle',
      description:
        'Subcategories sit one level under a main category. A category with products or subcategories cannot be deleted.',
    },
    access: { ...contentAccess, read: readVisibleCategories },
    hooks: {
      beforeChange: [categoryRules],
      afterChange: [...revalidateHooks.afterChange, categoryRenameChildren],
      beforeDelete: [categoryDeleteGuard],
    },
  },
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    {
      name: 'fullTitle',
      type: 'text',
      localized: true,
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Set automatically: "Main category › Subcategory".',
      },
    },
    { name: 'description', type: 'textarea', localized: true },
    {
      type: 'row',
      fields: [
        {
          name: 'parent',
          type: 'relationship',
          relationTo: 'product-categories',
          label: 'Parent category',
          // Only main categories can be parents, and never the category itself.
          filterOptions: ({ id }): Where =>
            id ? { and: [{ parent: { exists: false } }, { id: { not_equals: id } }] } : { parent: { exists: false } },
          admin: { description: 'Leave empty for a main category.' },
        },
        iconField(),
      ],
    },
    { name: 'coverImage', type: 'upload', relationTo: 'media' },
    {
      name: 'showOnSite',
      type: 'checkbox',
      label: 'Show on site',
      defaultValue: true,
      admin: {
        position: 'sidebar',
        description: 'Off: the category, its subcategories and their products disappear from the site (they stay here).',
      },
    },
    {
      name: 'specTemplate',
      type: 'array',
      labels: { singular: 'Spec', plural: 'Spec template' },
      admin: {
        description:
          'The specs every product in this category has. Subcategories also get their parent category\'s specs.',
        initCollapsed: false,
      },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'key',
              type: 'text',
              required: true,
              admin: { width: '25%', description: 'Short id, e.g. "resolution". Don\'t change it later.' },
              validate: (v: string | null | undefined) =>
                /^[a-z0-9-]+$/.test(v ?? '') || 'Lower-case letters, digits and dashes only.',
            },
            { name: 'label', type: 'text', required: true, localized: true, admin: { width: '45%' } },
            { name: 'unit', type: 'text', localized: true, admin: { width: '30%', description: 'e.g. GB, ports' } },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'type',
              type: 'select',
              required: true,
              defaultValue: 'text',
              options: [
                { label: 'Text', value: 'text' },
                { label: 'Number', value: 'number' },
                { label: 'Yes / no', value: 'boolean' },
                { label: 'Choice list', value: 'choice' },
              ],
              admin: { width: '40%' },
            },
            { name: 'required', type: 'checkbox', admin: { width: '20%' } },
            { name: 'filterable', type: 'checkbox', label: 'Use as a filter', admin: { width: '20%' } },
            {
              name: 'onCard',
              type: 'checkbox',
              label: 'Show on card',
              admin: {
                width: '20%',
                description: 'Listed on the product card; the rest go under "Full specs". A spec keyed "<key>-detail" shows as a second line under "<key>".',
              },
            },
          ],
        },
        {
          name: 'options',
          type: 'array',
          labels: { singular: 'Choice', plural: 'Choices' },
          admin: { condition: (_, sibling) => sibling?.type === 'choice' },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'value', type: 'text', required: true, admin: { width: '30%' } },
                { name: 'label', type: 'text', required: true, localized: true, admin: { width: '40%' } },
                {
                  name: 'group',
                  type: 'text',
                  admin: {
                    width: '30%',
                    description: 'Optional. Choices with the same group sit under it in the filter, e.g. "Intel" › Core i5, Core i7.',
                  },
                },
              ],
            },
          ],
        },
      ],
    },
    {
      name: 'products',
      type: 'join',
      collection: 'products',
      on: 'category',
      label: 'Products',
      defaultLimit: 100,
      admin: {
        defaultColumns: ['title', 'brand', 'inStock'],
        components: { Cell: '@/components/admin/join-count-cell#JoinCountCell' },
      },
    },
    {
      name: 'subcategories',
      type: 'join',
      collection: 'product-categories',
      on: 'parent',
      label: 'Subcategories',
      admin: {
        defaultColumns: ['title', 'showOnSite'],
        components: { Cell: '@/components/admin/join-count-cell#JoinCountCell' },
      },
    },
  ],
})
