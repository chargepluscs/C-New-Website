import type { PromoPopup } from '@/payload-types'

import { routes } from './routes'

type Reference = NonNullable<PromoPopup['reference']>

const path: Record<Reference['relationTo'], (slug: string) => string> = {
  products: routes.product,
  'product-categories': routes.productCategory,
  services: routes.service,
  software: routes.softwareItem,
  pages: (slug) => (slug === 'home' ? routes.home : `/${slug}`),
  posts: routes.insight,
}

/**
 * Where the popup's button goes (no language prefix), or null for no button. A deleted or
 * unpublished target isn't populated, so the button disappears instead of leading to a 404.
 */
export function promoHref(promo: Pick<PromoPopup, 'linkType' | 'reference' | 'url'>): string | null {
  if (promo.linkType === 'none') return null
  if (promo.linkType === 'custom') return promo.url || null
  const ref = promo.reference
  if (!ref || typeof ref.value !== 'object' || !ref.value?.slug) return null
  return path[ref.relationTo](ref.value.slug)
}
