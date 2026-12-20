import { ValidationError, type CollectionBeforeChangeHook } from 'payload'

import { publishedOrStaff } from '../access'
import { videoIdFromUrl } from '../lib/youtube/ids'
import { contentCollection } from './_shared'

/** Optional video: keep the ID from the link; refuse a link that isn't a YouTube video. */
const postVideoId: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  const url = (data.videoUrl ?? originalDoc?.videoUrl ?? '').trim()
  if (!url) {
    data.videoId = null
    return data
  }
  const id = videoIdFromUrl(url)
  if (!id) {
    throw new ValidationError({
      collection: 'posts',
      errors: [{ path: 'videoUrl', message: 'Paste a YouTube video link (youtube.com/watch?v=…, youtu.be/… or /shorts/…).' }],
    })
  }
  data.videoId = id
  return data
}

export const Posts = contentCollection({
  slug: 'posts',
  singular: 'Insight',
  plural: 'Insights',
  group: 'Insights',
  withOrder: false,
  columns: ['title', 'category', 'publishedAt', '_status', 'isPlaceholder'],
  extra: {
    defaultSort: '-publishedAt',
    versions: { drafts: true, maxPerDoc: 20 },
    hooks: { beforeChange: [postVideoId] },
  },
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    { name: 'category', type: 'relationship', relationTo: 'post-categories' },
    { name: 'excerpt', type: 'textarea', required: true, localized: true },
    { name: 'coverImage', type: 'upload', relationTo: 'media' },
    { name: 'body', type: 'richText', localized: true },
    {
      type: 'row',
      fields: [
        {
          name: 'videoUrl',
          type: 'text',
          label: 'Video (YouTube)',
          admin: {
            description: 'Optional. Paste a video link from the Charge+ YouTube channel: its thumbnail and a link show after the article.',
          },
        },
        { name: 'videoId', type: 'text', admin: { readOnly: true } },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'publishedAt',
          type: 'date',
          required: true,
          defaultValue: () => new Date().toISOString(),
        },
        { name: 'readingMinutes', type: 'number', min: 1, defaultValue: 5 },
        { name: 'author', type: 'relationship', relationTo: 'team' },
      ],
    },
    { name: 'relatedServices', type: 'relationship', relationTo: 'services', hasMany: true },
  ],
})

Posts.access = { ...Posts.access, read: publishedOrStaff }
