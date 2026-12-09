import { getTranslations } from 'next-intl/server'

import { headerCopy } from '@/components/blocks/header-copy'
import { ButtonLink } from '@/components/ui/button'
import { SectionHeader } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import { VideoGrid } from '@/components/video/video-grid'
import { routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'
import { getSiteVideos } from '@/lib/youtube/site-videos'
import type { VideosBlock } from '@/payload-types'

/** Homepage "Latest videos" (§8.1 D): hidden while YouTube is switched off or has no videos. */
export async function LatestVideos({ locale, block }: { locale: string; block?: Partial<VideosBlock> }) {
  const settings = await getSettings(locale)
  if (!settings.youtube.enabled || settings.youtube.homeCount < 1) return null
  const videos = (await getSiteVideos(locale)).slice(0, settings.youtube.homeCount)
  if (!videos.length) return null
  const t = await getTranslations({ locale, namespace: 'Videos' })
  const h = headerCopy(block, t)

  return (
    <Section id="videos" tone="light">
      <SectionHeader
        eyebrow={h.eyebrow}
        lead={h.lead}
        accent={h.accent}
        lede={h.lede}
        action={
          <ButtonLink href={routes.videos} variant="outline-dark">
            {t('cta')}
          </ButtonLink>
        }
      />
      <VideoGrid videos={videos} locale={locale} />
    </Section>
  )
}
