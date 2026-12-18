import type { CatalogueEntry, Condition } from '@/components/catalogue/types'
import { mediaUrl, rel } from '@/lib/cms'
import { routes } from '@/lib/routes'
import type { Brand, Product, ProductCategory } from '@/payload-types'

import { categoryHelpers } from './filters'
import { type SpecLabels, splitSpecs } from './specs'

/**
 * Catalogue cards' data (§8.1 F): the card specs and the rest, the condition and the product URL.
 * The WhatsApp and "Copy specs" texts are built from these in the browser
 * (src/components/catalogue/share.ts), so they say exactly what the card shows.
 */
export function catalogueEntries(
  products: Product[],
  categories: ProductCategory[],
  opts: {
    locale: string
    labels: SpecLabels
    absolute: (path: string) => string
  },
): CatalogueEntry[] {
  const { mainOf, templateOf, catOf } = categoryHelpers(categories)
  return products.map((p) => {
    const cat = catOf(p)
    const main = mainOf(cat)
    const brand = rel<Brand>(p.brand)?.name
    const { card, more } = splitSpecs(p.specs, templateOf(cat), opts.labels)
    const price = p.priceEgp && p.priceEgp > 0 ? p.priceEgp : null
    const href = routes.product(p.slug)
    const url = opts.absolute(`/${opts.locale}${href}`)
    const condition = (p.condition ?? 'new') as Condition
    return {
      key: String(p.id),
      href,
      title: p.title,
      subtitle: [cat?.title ?? main?.title, brand && !p.title.startsWith(brand) ? brand : null]
        .filter(Boolean)
        .join(' · '),
      category: cat?.title ?? '',
      condition,
      price,
      inStock: p.inStock !== false,
      image: mediaUrl(p.images?.[0], 'card') ?? null,
      card,
      more,
      bestFor: p.bestFor?.trim() || null,
      url,
    }
  })
}
