import { getTranslations } from 'next-intl/server'

import { VideoCard, type VideoItem } from './video-card'
import { videoJsonLd } from '@/lib/youtube/site-videos'

/** A grid of click-to-play videos with their VideoObject structured data. */
export async function VideoGrid({
  videos,
  locale,
  className = 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3',
}: {
  videos: VideoItem[]
  locale: string
  className?: string
}) {
  const t = await getTranslations({ locale, namespace: 'Videos' })
  const ld = videoJsonLd(videos)
  return (
    <>
      <ul className={className}>
        {videos.map((v) => (
          <li key={v.id}>
            <VideoCard video={v} locale={locale} playLabel={t.raw('play') as string} />
          </li>
        ))}
      </ul>
      {ld.length ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }}
        />
      ) : null}
    </>
  )
}
