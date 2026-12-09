import { contentCollection } from './_shared'

/** Product brands (§8.1 E): one record per brand, so the brand filter has no typo duplicates. */
export const Brands = contentCollection({
  slug: 'brands',
  singular: 'Brand',
  plural: 'Brands',
  group: 'Catalogue',
  useAsTitle: 'name',
  fields: [
    { name: 'name', type: 'text', required: true, unique: true },
    { name: 'logo', type: 'upload', relationTo: 'media' },
  ],
})
