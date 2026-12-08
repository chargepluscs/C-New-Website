import { contentCollection } from './_shared'

export const Products = contentCollection({
  slug: 'products',
  singular: 'Product',
  plural: 'Products',
  group: 'Catalogue',
  columns: ['title', 'category', 'brand', 'inStock', 'isPlaceholder'],
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    {
      type: 'row',
      fields: [
        { name: 'category', type: 'relationship', relationTo: 'product-categories', required: true },
        { name: 'brand', type: 'text' },
        { name: 'sku', type: 'text', label: 'Model / SKU' },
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
      name: 'specs',
      type: 'array',
      labels: { singular: 'Spec', plural: 'Specifications' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', type: 'text', required: true, localized: true },
            { name: 'value', type: 'text', required: true, localized: true },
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
