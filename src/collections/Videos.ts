import { ValidationError, type CollectionBeforeChangeHook } from 'payload'

import { videoIdFromUrl } from '../lib/youtube/ids'
import { contentCollection } from './_shared'

/** The URL's video ID is stored on save; a URL without one is refused. */
const setVideoId: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  const url = data.url ?? originalDoc?.url
  const id = videoIdFromUrl(url)
  if (!id) {
    throw new ValidationError({
      collection: 'videos',
      errors: [{ path: 'url', message: 'Paste a YouTube video URL (youtube.com/watch?v=…, youtu.be/…, or /shorts/…).' }],
    })
  }
  data.videoId = id
  return data
}

/**
 * Hand-picked YouTube videos (§8.1 D): any video URL, a title in both languages, pinned first on
 * /videos and shown on the services, industries and case studies they are linked to. The
 * channel's latest uploads come from its feed automatically; nothing needs adding here for those.
 */
export const Videos = contentCollection({
  slug: 'videos',
  singular: 'Video',
  plural: 'Videos',
  group: 'Content',
  columns: ['title', 'pinned', 'publishedAt', 'order', 'isPlaceholder'],
  extra: { hooks: { beforeChange: [setVideoId] } },
  fields: [
    {
      name: 'url',
      type: 'text',
      required: true,
      label: 'YouTube URL',
      admin: { description: 'Any YouTube link to the video: watch, youtu.be or shorts.' },
    },
    { name: 'videoId', type: 'text', index: true, admin: { readOnly: true, position: 'sidebar' } },
    { name: 'title', type: 'text', required: true, localized: true },
    { name: 'description', type: 'textarea', localized: true },
    {
      type: 'row',
      fields: [
        {
          name: 'pinned',
          type: 'checkbox',
          defaultValue: true,
          admin: { description: 'Shown first on the videos page and the homepage.' },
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
        { name: 'industries', type: 'relationship', relationTo: 'industries', hasMany: true },
        { name: 'caseStudies', type: 'relationship', relationTo: 'case-studies', hasMany: true },
      ],
    },
  ],
})
