import { ValidationError, type CollectionBeforeChangeHook } from 'payload'

import { videoIdFromUrl } from '../lib/youtube/ids'
import { contentCollection } from './_shared'

/** Demo video: keep the ID from the link; refuse a link that isn't a YouTube video. */
const demoVideoId: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  const url = (data.videoUrl ?? originalDoc?.videoUrl ?? '').trim()
  if (!url) {
    data.videoId = null
    return data
  }
  const id = videoIdFromUrl(url)
  if (!id) {
    throw new ValidationError({
      collection: 'software',
      errors: [{ path: 'videoUrl', message: 'Paste a YouTube video link (youtube.com/watch?v=…, youtu.be/… or /shorts/…).' }],
    })
  }
  data.videoId = id
  return data
}

/**
 * Software Integrated Solutions: Charge+'s own systems, the websites it built and the
 * integrations it delivered for clients. Each has a card (logo, title, summary) on
 * /software and on the service page, and its own page at /software/<slug> with the demo video.
 */
export const Software = contentCollection({
  slug: 'software',
  singular: 'Software',
  plural: 'Software',
  group: 'Software',
  columns: ['title', 'category', 'order', 'isPlaceholder'],
  extra: { hooks: { beforeChange: [demoVideoId] } },
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    {
      name: 'summary',
      type: 'textarea',
      required: true,
      localized: true,
      admin: { description: 'One or two sentences. Shown on the card and at the top of the page.' },
    },
    {
      type: 'row',
      fields: [
        { name: 'category', type: 'relationship', relationTo: 'software-categories', required: true },
        {
          name: 'logo',
          type: 'upload',
          relationTo: 'media',
          admin: { description: 'Card and page logo. Empty: the client’s logo, if a client is set.' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'client',
          type: 'relationship',
          relationTo: 'clients',
          admin: { description: 'For work done for a client (e.g. their website).' },
        },
        {
          name: 'liveUrl',
          type: 'text',
          label: 'Live link',
          admin: { description: 'Optional https:// link, e.g. the live website.' },
          validate: (v: string | null | undefined) =>
            !v || /^https?:\/\/\S+$/.test(v) || 'A full link starting with https://',
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'videoUrl',
          type: 'text',
          label: 'Demo video (YouTube)',
          admin: { description: 'Paste the demo video link from the Charge+ YouTube channel.' },
        },
        { name: 'videoId', type: 'text', admin: { readOnly: true } },
      ],
    },
    {
      name: 'features',
      type: 'array',
      labels: { singular: 'Feature', plural: 'Key features' },
      fields: [
        { name: 'title', type: 'text', required: true, localized: true },
        { name: 'body', type: 'textarea', localized: true },
      ],
    },
    { name: 'body', type: 'richText', localized: true, label: 'Description' },
    {
      name: 'caseStudy',
      type: 'relationship',
      relationTo: 'case-studies',
      admin: { position: 'sidebar', description: 'Optional: linked from the page as "Read the story".' },
    },
  ],
})
