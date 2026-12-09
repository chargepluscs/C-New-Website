'use client'

import { Play } from 'lucide-react'
import { useState } from 'react'

import { embedUrl, thumbnailUrl } from '@/lib/youtube/ids'

export type VideoItem = {
  id: string
  title: string
  description?: string | null
  published?: string | null
  thumbnail?: string | null
}

/**
 * Click-to-play YouTube video (§8.1 D): only the thumbnail loads with the page; the
 * youtube-nocookie.com player (and its cookies and scripts) loads when the visitor presses play.
 */
export function VideoCard({
  video,
  locale,
  playLabel,
  headingLevel = 'h3',
}: {
  video: VideoItem
  locale: string
  /** "Play: {title}" */
  playLabel: string
  headingLevel?: 'h2' | 'h3'
}) {
  const [playing, setPlaying] = useState(false)
  const Heading = headingLevel
  const date = video.published
    ? new Intl.DateTimeFormat(`${locale}-u-nu-latn`, { dateStyle: 'medium' }).format(new Date(video.published))
    : null

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-soft">
      <div className="relative aspect-video bg-forest-950">
        {playing ? (
          <iframe
            src={`${embedUrl(video.id)}?autoplay=1&rel=0`}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="absolute inset-0 size-full"
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={playLabel.replace('{title}', video.title)}
            className="group absolute inset-0 grid place-items-center"
          >
            {/* YouTube's own CDN image (already sized): no need to proxy it through next/image. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={thumbnailUrl(video.id)}
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-105"
            />
            <span className="relative grid size-16 place-items-center rounded-full bg-white/95 text-green-700 shadow-lg transition group-hover:scale-110 group-focus-visible:scale-110">
              <Play aria-hidden className="size-7 translate-x-0.5 fill-current" />
            </span>
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <Heading className="line-clamp-2 text-base leading-snug font-bold text-forest-900">
          <bdi>{video.title}</bdi>
        </Heading>
        {date ? (
          <p className="text-sm text-slate-500">
            <time dateTime={video.published!}>{date}</time>
          </p>
        ) : null}
      </div>
    </article>
  )
}
