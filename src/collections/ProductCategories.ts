import { iconField } from '../fields'
import { contentCollection } from './_shared'

export const ProductCategories = contentCollection({
  slug: 'product-categories',
  singular: 'Product category',
  plural: 'Product categories',
  group: 'Catalogue',
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    { name: 'description', type: 'textarea', localized: true },
    iconField(),
  ],
})
