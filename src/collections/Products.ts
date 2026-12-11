import { contentAccess } from '../access'
import { productSpecRules, readVisibleProducts } from '../hooks/catalogue'
import { contentCollection } from './_shared'

export const Products = contentCollection({
  slug: 'products',
  singular: 'Product',
  plural: 'Products',
  group: 'Catalogue',
  columns: ['title', 'category', 'brand', 'condition', 'priceEgp', 'inStock', 'isPlaceholder'],
  extra: {
    access: { ...contentAccess, read: readVisibleProducts },
    hooks: { beforeChange: [productSpecRules] },
  },
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    {
      type: 'row',
      fields: [
        {
          name: 'category',
          type: 'relationship',
          relationTo: 'product-categories',
          required: true,
          admin: {
            description: 'Its spec template is added to the specs below on save.',
            sortOptions: 'fullTitle', // "Networking", "Networking › Switches", …: grouped by parent
          },
        },
        { name: 'brand', type: 'relationship', relationTo: 'brands' },
        { name: 'sku', type: 'text', label: 'Model / SKU' },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'condition',
          type: 'select',
          required: true,
          defaultValue: 'new',
          options: [
            { label: 'New', value: 'new' },
            { label: 'Used', value: 'used' },
            { label: 'Refurbished', value: 'refurbished' },
          ],
          admin: { width: '30%', description: 'Shown as a badge and used as a filter.' },
        },
        {
          name: 'bestFor',
          type: 'text',
          localized: true,
          label: 'Best for',
          admin: { width: '70%', description: 'Who it suits, e.g. "Office staff who want a 15.6\" screen".' },
        },
      ],
    },
    { name: 'summary', type: 'textarea', required: true, localized: true },
    {
      name: 'images',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
      admin: { description: 'The first image is the main one.' },
    },
    { name: 'description', type: 'richText', localized: true },
    {
      name: 'specsFromCategory',
      type: 'ui',
      admin: { components: { Field: '@/components/admin/specs-from-category#SpecsFromCategory' } },
    },
    {
      name: 'specs',
      type: 'array',
      labels: { singular: 'Spec', plural: 'Specifications' },
      admin: {
        description:
          'Rows from the category\'s template come first (their label is set by the template); add your own rows below them.',
        components: { RowLabel: '@/components/admin/spec-row-label#SpecRowLabel' },
      },
      fields: [
        { name: 'key', type: 'text', admin: { hidden: true } },
        {
          type: 'row',
          fields: [
            {
              name: 'label',
              type: 'text',
              localized: true,
              admin: { width: '40%' },
              validate: (v: string | null | undefined, { siblingData }: { siblingData: { key?: string | null } }) =>
                Boolean(siblingData?.key) || Boolean(v?.trim()) || 'Give your spec a label.',
            },
            { name: 'value', type: 'text', localized: true, admin: { width: '60%' } },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'priceEgp',
          type: 'number',
          min: 0,
          admin: { description: 'Leave empty to show "Ask for price"' },
        },
        { name: 'inStock', type: 'checkbox', defaultValue: true },
        { name: 'featured', type: 'checkbox' },
      ],
    },
  ],
})
