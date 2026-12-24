import { getTranslations } from 'next-intl/server'

import { getPromoPopup, mediaUrl, rel } from '@/lib/cms'
import { celebratedYear } from '@/lib/new-year'
import { promoHref } from '@/lib/promo'
import type { Media, PromoPopup as Promo } from '@/payload-types'

import { PromoPopupDialog } from './promo-popup-dialog'

/** Promotion window, managed in the admin under Settings → Promotion popup. */
export async function PromoPopup({ locale }: { locale: string }) {
  let promo: Promo
  try {
    promo = await getPromoPopup(locale)
  } catch {
    return null // Database unavailable: the page matters more than the promotion.
  }
  if (!promo.enabled || !promo.title) return null

  const t = await getTranslations({ locale, namespace: 'Common' })
  const image = mediaUrl(promo.image, 'card')
  return (
    <PromoPopupDialog
      version={promo.updatedAt ?? ''}
      badge={promo.badge ?? ''}
      title={promo.title}
      text={promo.text ?? ''}
      image={image ? { src: image, alt: rel<Media>(promo.image)?.alt ?? '' } : null}
      href={promoHref(promo)}
      newYear={promo.design === 'new-year' ? celebratedYear() : null}
      labels={{
        button: promo.buttonLabel || t('learnMore'),
        close: t('close'),
        external: t('externalLink'),
      }}
    />
  )
}
