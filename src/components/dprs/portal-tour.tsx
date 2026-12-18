import { getTranslations } from 'next-intl/server'

import { headerCopy } from '@/components/blocks/header-copy'
import { SectionHeader } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import { mediaUrl, rel } from '@/lib/cms'
import type { Media, TourBlock } from '@/payload-types'

import { PortalTourClient, type TourStep } from './portal-tour-client'

/** "Tour the portal": real screenshots, one tab per screen; Arabic pages use the Arabic shots. */
export async function PortalTour({ locale, block }: { locale: string; block: TourBlock }) {
  const t = await getTranslations({ locale, namespace: 'PortalTour' })
  const h = headerCopy(block, t)
  const steps = (block.items ?? []).flatMap((item): TourStep[] => {
    const media = (locale === 'ar' && item.imageAr) || item.image
    const src = mediaUrl(media, 'hero')
    const full = mediaUrl(media)
    if (!src || !full) return []
    return [{ title: item.title, body: item.body, src, full, alt: rel<Media>(media)?.alt || item.title }]
  })
  if (!steps.length) return null

  return (
    <Section id={block.anchor || 'tour'} tone="dark" className="overflow-hidden">
      <SectionHeader tone="dark" align="center" eyebrow={h.eyebrow} lead={h.lead} accent={h.accent} lede={h.lede} />
      <PortalTourClient steps={steps} openLabel={t('open')} />
    </Section>
  )
}
