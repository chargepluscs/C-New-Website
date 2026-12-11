import { ValidationError, type CollectionBeforeChangeHook } from 'payload'

import type { FeedVideo } from '../lib/youtube/feed'
import { videoIdFromUrl } from '../lib/youtube/ids'
import { fetchVideoInfo } from '../lib/youtube/oembed'
import { contentCollection } from './_shared'

/**
 * On save: the video ID from the link (a link without one is refused) and, when the link is new
 * or the title is empty, the title from YouTube. The upload date comes from the channel feed
 * cache when the video is one of the channel's recent uploads.
 */
const fromYouTube: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  const url = data.url ?? originalDoc?.url
  const id = videoIdFromUrl(url)
  const fail = (path: string, message: string) => {
    throw new ValidationError({ collection: 'videos', errors: [{ path, message }] })
  }
  if (!id) return fail('url', 'Paste a YouTube video link (youtube.com/watch?v=…, youtu.be/…, or /shorts/…).')
  const isNew = id !== originalDoc?.videoId
  data.videoId = id
  const title = (data.title ?? originalDoc?.title ?? '').trim()
  if (isNew || !title) {
    try {
      const info = await fetchVideoInfo(id)
      // Only the default language takes YouTube's title; Arabic falls back to it until filled in.
      if (!title || (isNew && !data.title?.trim() && req.locale !== 'ar')) data.title = info.title
    } catch (e) {
      if (!title) return fail('title', (e as Error).message)
      if ((e as Error).message.includes('no public video') || (e as Error).message.includes('private')) {
        return fail('url', (e as Error).message)
      }
    }
  }
  if (!data.publishedAt && !originalDoc?.publishedAt) {
    const cache = await req.payload
      .findGlobal({ slug: 'youtube-cache', depth: 0, overrideAccess: true, req })
      .catch(() => null)
    const hit = (Array.isArray(cache?.videos) ? (cache.videos as FeedVideo[]) : []).find((v) => v.id === id)
    if (hit?.published) data.publishedAt = hit.published
  }
  return data
}

/**
 * Videos added by link (§8.1 D): paste a YouTube link, the title comes from YouTube. All of them
 * show on /videos (pinned first) and on the services and case studies they're linked to. The
 * channel's latest uploads come from its feed automatically; nothing needs adding here for those.
 */
export const Videos = contentCollection({
  slug: 'videos',
  singular: 'Video',
  plural: 'Videos',
  group: 'Content',
  columns: ['title', 'pinned', 'publishedAt', 'order', 'isPlaceholder'],
  extra: { hooks: { beforeChange: [fromYouTube] } },
  fields: [
    {
      name: 'url',
      type: 'text',
      required: true,
      label: 'YouTube URL',
      admin: {
        description:
          'Paste any YouTube link (watch, youtu.be or shorts) and save: the title is filled in from YouTube.',
      },
    },
    { name: 'videoId', type: 'text', index: true, admin: { readOnly: true, position: 'sidebar' } },
    {
      name: 'title',
      type: 'text',
      localized: true,
      admin: { description: 'Leave empty to use the title on YouTube. Add the Arabic title in العربية.' },
    },
    { name: 'description', type: 'textarea', localized: true },
    {
      type: 'row',
      fields: [
        {
          name: 'pinned',
          type: 'checkbox',
          defaultValue: false,
          admin: { description: 'Pinned videos come first; the others are listed with the channel’s videos, newest first.' },
        },
        {
          name: 'publishedAt',
          type: 'date',
          admin: { description: 'When it went up on YouTube (for search engines).' },
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Show on these pages',
      fields: [
        { name: 'services', type: 'relationship', relationTo: 'services', hasMany: true },
        // Industries have no pages any more; kept (hidden) so the database column stays.
        { name: 'industries', type: 'relationship', relationTo: 'industries', hasMany: true, admin: { hidden: true } },
        { name: 'caseStudies', type: 'relationship', relationTo: 'case-studies', hasMany: true },
      ],
    },
  ],
})
