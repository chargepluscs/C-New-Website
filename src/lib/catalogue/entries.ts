import type { CatalogueEntry, Condition } from '@/components/catalogue/types'
import { mediaUrl, rel } from '@/lib/cms'
import { routes } from '@/lib/routes'
import type { Brand, Product, ProductCategory } from '@/payload-types'

import { categoryHelpers } from './filters'
import { type SpecLabels, splitSpecs } from './specs'

/**
 * Catalogue cards' data (§8.1 F): the card specs and the rest, the condition, and the WhatsApp
 * text with the model, its specs and the price, so "Ask on WhatsApp" and "Copy specs" say exactly
 * what the card shows.
 */
export function catalogueEntries(
  products: Product[],
  categories: ProductCategory[],
  opts: {
    locale: string
    labels: SpecLabels & { currency: string; askPrice: string; price: string; bestFor: string }
    /** The intro line of the WhatsApp message for a product. */
    message: (title: string, url: string) => string
    wa: (text: string) => string
    absolute: (path: string) => string
  },
): CatalogueEntry[] {
  const { mainOf, templateOf, catOf } = categoryHelpers(categories)
  const fmt = new Intl.NumberFormat(`${opts.locale}-u-nu-latn`)
  return products.map((p) => {
    const cat = catOf(p)
    const main = mainOf(cat)
    const brand = rel<Brand>(p.brand)?.name
    const { card, more } = splitSpecs(p.specs, templateOf(cat), opts.labels)
    const price = p.priceEgp && p.priceEgp > 0 ? p.priceEgp : null
    const href = routes.product(p.slug)
    const lines = [
      `*${p.title}*`,
      ...[...card, ...more].map((s) => `${s.label}: ${s.value}${s.detail ? ` (${s.detail})` : ''}`),
      ...(p.bestFor?.trim() ? [`${opts.labels.bestFor}: ${p.bestFor.trim()}`] : []),
      `${opts.labels.price}: ${price !== null ? `${fmt.format(price)} ${opts.labels.currency}` : opts.labels.askPrice}`,
    ]
    const specText = lines.join('\n')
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
      waHref: opts.wa(`${opts.message(p.title, url)}\n\n${specText}`),
      copyText: `${specText}\n${url}`,
    }
  })
}
