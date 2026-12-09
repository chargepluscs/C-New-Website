import type { GlobalConfig } from 'payload'

import { isAdmin } from '../access'

/**
 * Last good copy of the YouTube channel feed (src/lib/youtube/videos.ts). Server-only data:
 * admins can look at it (for "why don't new videos show?"), nobody edits it by hand.
 */
export const YouTubeCache: GlobalConfig = {
  slug: 'youtube-cache',
  label: 'YouTube feed cache',
  admin: { group: 'Settings', hidden: ({ user }) => !(user as { roles?: string[] } | null)?.roles?.includes('admin') },
  access: { read: isAdmin, update: () => false },
  fields: [
    { name: 'channelId', type: 'text', admin: { readOnly: true } },
    { name: 'fetchedAt', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'lastError', type: 'text', admin: { readOnly: true } },
    { name: 'videos', type: 'json', admin: { readOnly: true } },
  ],
}
