import { getTranslations } from 'next-intl/server'

import { Section } from '@/components/ui/section'
import { getRelatedVideos } from '@/lib/youtube/site-videos'

import { VideoGrid } from './video-grid'

/** Hand-picked videos linked to a service, industry or case study; nothing when there are none. */
export async function RelatedVideos({
  locale,
  field,
  id,
}: {
  locale: string
  field: 'services' | 'industries' | 'caseStudies'
  id: number
}) {
  const videos = await getRelatedVideos(locale, field, id)
  if (!videos.length) return null
  const t = await getTranslations({ locale, namespace: 'Videos' })
  return (
    <Section tone="light" id="videos" aria-labelledby="related-videos">
      <h2 id="related-videos" className="mb-8 text-3xl font-extrabold tracking-tight text-forest-900 rtl:font-bold rtl:tracking-normal">
        {t('related')}
      </h2>
      <VideoGrid videos={videos} locale={locale} />
    </Section>
  )
}
