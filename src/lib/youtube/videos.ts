import type { Payload } from 'payload'

import { type FeedVideo, fetchFeed } from './feed'

/**
 * The channel's latest uploads, refreshed at most hourly (§8.1 D). Two cache layers:
 * - memory: no database read on most renders;
 * - the hidden `youtube-cache` global: survives restarts and is shared by every process, and
 *   holds the last good list, which is served whenever YouTube can't be reached.
 * After a failed refresh the next try waits 10 minutes, so an outage costs one slow request at most.
 */
const HOUR = 60 * 60 * 1000
const RETRY = 10 * 60 * 1000

type Entry = { channelId: string; at: number; videos: FeedVideo[] }
let memory: Entry | null = null

export function resetYouTubeMemoryCache() {
  memory = null
}

type Stored = { channelId?: string | null; fetchedAt?: string | null; videos?: unknown }

export async function getChannelVideos(
  payload: Payload,
  channelId: string | null | undefined,
  { now = Date.now(), fetchImpl }: { now?: number; fetchImpl?: typeof fetch } = {},
): Promise<FeedVideo[]> {
  if (!channelId) return []
  if (memory?.channelId === channelId && now - memory.at < HOUR) return memory.videos

  let stored: Stored | null = null
  try {
    stored = (await payload.findGlobal({ slug: 'youtube-cache', depth: 0, overrideAccess: true })) as Stored
  } catch {
    // No database: work from YouTube and memory only.
  }
  const storedVideos =
    stored?.channelId === channelId && Array.isArray(stored.videos) ? (stored.videos as FeedVideo[]) : null
  const storedAt = stored?.fetchedAt ? Date.parse(stored.fetchedAt) : 0
  if (storedVideos && now - storedAt < HOUR) {
    memory = { channelId, at: storedAt, videos: storedVideos }
    return storedVideos
  }

  try {
    const videos = await fetchFeed(channelId, fetchImpl ? { fetchImpl } : {})
    memory = { channelId, at: now, videos }
    await payload
      .updateGlobal({
        slug: 'youtube-cache',
        data: { channelId, fetchedAt: new Date(now).toISOString(), videos, lastError: null },
        overrideAccess: true,
        context: { disableRevalidate: true },
      })
      .catch(() => {})
    return videos
  } catch (e) {
    const fallback = storedVideos ?? (memory?.channelId === channelId ? memory.videos : [])
    payload.logger.warn(`[youtube] feed refresh failed, serving ${fallback.length} cached videos: ${String(e)}`)
    memory = { channelId, at: now - HOUR + RETRY, videos: fallback }
    await payload
      .updateGlobal({
        slug: 'youtube-cache',
        data: { lastError: `${new Date(now).toISOString()}: ${String(e)}`.slice(0, 500) },
        overrideAccess: true,
        context: { disableRevalidate: true },
      })
      .catch(() => {})
    return fallback
  }
}
