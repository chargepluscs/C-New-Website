import { cache } from 'react'

import type { VideoItem } from '@/components/video/video-card'
import { getPayloadClient, getVideos } from '@/lib/cms'
import { getSettings } from '@/lib/settings'
import type { Video } from '@/payload-types'

import { embedUrl, thumbnailUrl, watchUrl } from './ids'
import { getChannelVideos } from './videos'

const fromDoc = (v: Video): VideoItem => ({
  id: v.videoId ?? '',
  title: v.title ?? '',
  description: v.description,
  published: v.publishedAt,
})

/**
 * Videos for the site, when SiteSettings → YouTube is switched on: pinned videos first, then
 * videos added in the admin and the channel's latest uploads, newest first, without duplicates. Never throws: with YouTube or the
 * database down it returns what it has, possibly nothing.
 */
export const getSiteVideos = cache(async (locale: string): Promise<VideoItem[]> => {
  const settings = await getSettings(locale)
  if (!settings.youtube.enabled) return []
  const [docs, feed] = await Promise.all([
    getVideos(locale).catch(() => [] as Video[]),
    getPayloadClient()
      .then((payload) => getChannelVideos(payload, settings.youtube.channelId))
      .catch(() => []),
  ])
  // Pinned first (in the admin's order), then added and channel videos together, newest first.
  const added = docs.filter((v) => v.videoId && v.title)
  const pinned = added.filter((v) => v.pinned).map(fromDoc)
  const seen = new Set(pinned.map((v) => v.id))
  const rest = [
    ...added.filter((v) => !v.pinned).map(fromDoc),
    ...feed.map((v) => ({ id: v.id, title: v.title, description: v.description, published: v.published })),
  ].filter((v) => !seen.has(v.id) && (seen.add(v.id), true))
  rest.sort((a, b) => (b.published ?? '').localeCompare(a.published ?? ''))
  return [...pinned, ...rest]
})

/** Hand-picked videos linked to one service, industry or case study (whatever the switch). */
export async function getRelatedVideos(
  locale: string,
  field: 'services' | 'industries' | 'caseStudies',
  id: number,
): Promise<VideoItem[]> {
  const settings = await getSettings(locale)
  if (!settings.youtube.enabled) return []
  const docs = await getVideos(locale).catch(() => [] as Video[])
  return docs
    .filter((v) => v.videoId && v.title && (v[field] ?? []).some((r) => (typeof r === 'object' ? r.id : r) === id))
    .map(fromDoc)
}

/** schema.org VideoObject for each video (uploadDate is required, so undated videos are left out). */
export function videoJsonLd(videos: VideoItem[]) {
  return videos
    .filter((v) => v.published)
    .map((v) => ({
      '@context': 'https://schema.org',
      '@type': 'VideoObject',
      name: v.title,
      description: v.description?.trim() || v.title,
      thumbnailUrl: [thumbnailUrl(v.id)],
      uploadDate: v.published,
      embedUrl: embedUrl(v.id),
      contentUrl: watchUrl(v.id),
    }))
}
