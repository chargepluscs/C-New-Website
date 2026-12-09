import { readFileSync } from 'node:fs'
import path from 'node:path'

import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import config from '@/payload.config'
import { getChannelVideos, resetYouTubeMemoryCache } from '@/lib/youtube/videos'

/**
 * §8.1 D "done when": the site shows the channel's uploads with no API key and still renders when
 * YouTube is unreachable. The feed is faked (saved sample); the database cache is real and put
 * back afterwards. Also: the channel ID lookup when SiteSettings → YouTube is saved.
 */
const sample = readFileSync(path.resolve(__dirname, '../fixtures/youtube-feed.xml'), 'utf8')
const CHANNEL = 'UCabcdefghijklmnopqrstuv'
const HOUR = 60 * 60 * 1000
const ctx = { disableRevalidate: true }

let payload: Payload
let savedCache: Record<string, unknown>
let savedYoutube: Record<string, unknown> | undefined
let calls = 0

const feedOk = (async () => {
  calls++
  return new Response(sample, { status: 200 })
}) as unknown as typeof fetch
const feedDown = (async () => {
  calls++
  throw new TypeError('fetch failed')
}) as unknown as typeof fetch

beforeAll(async () => {
  payload = await getPayload({ config: await config })
  const c = await payload.findGlobal({ slug: 'youtube-cache', depth: 0 })
  savedCache = { channelId: c.channelId, fetchedAt: c.fetchedAt, videos: c.videos, lastError: c.lastError }
  savedYoutube = (await payload.findGlobal({ slug: 'site-settings', depth: 0 })).youtube as Record<string, unknown>
})

afterAll(async () => {
  await payload.updateGlobal({ slug: 'youtube-cache', data: savedCache as never, context: ctx })
  if (savedYoutube) {
    await payload.updateGlobal({ slug: 'site-settings', data: { youtube: savedYoutube } as never, context: ctx })
  }
})

beforeEach(async () => {
  resetYouTubeMemoryCache()
  calls = 0
  await payload.updateGlobal({
    slug: 'youtube-cache',
    data: { channelId: null, fetchedAt: null, videos: null, lastError: null },
    context: ctx,
  })
})

describe('Channel videos cache', () => {
  it('fetches once, then serves from memory and the database for an hour', async () => {
    const now = Date.parse('2026-12-10T10:00:00Z')
    expect((await getChannelVideos(payload, CHANNEL, { now, fetchImpl: feedOk })).map((v) => v.id)).toEqual([
      'BBBBBBBBBB2',
      'AAAAAAAAAA1',
    ])
    await getChannelVideos(payload, CHANNEL, { now: now + 10 * 60 * 1000, fetchImpl: feedOk })
    expect(calls).toBe(1)

    // Another process (empty memory) uses the database copy.
    resetYouTubeMemoryCache()
    expect(await getChannelVideos(payload, CHANNEL, { now: now + 30 * 60 * 1000, fetchImpl: feedOk })).toHaveLength(2)
    expect(calls).toBe(1)
    const stored = await payload.findGlobal({ slug: 'youtube-cache' })
    expect(stored.channelId).toBe(CHANNEL)

    // After an hour it refreshes.
    await getChannelVideos(payload, CHANNEL, { now: now + HOUR + 1, fetchImpl: feedOk })
    expect(calls).toBe(2)
  })

  it('serves the last good list when YouTube is unreachable, and retries after 10 minutes', async () => {
    const now = Date.parse('2026-12-10T10:00:00Z')
    await getChannelVideos(payload, CHANNEL, { now, fetchImpl: feedOk })
    resetYouTubeMemoryCache() // e.g. a restart

    const later = now + 2 * HOUR
    expect(await getChannelVideos(payload, CHANNEL, { now: later, fetchImpl: feedDown })).toHaveLength(2)
    expect(calls).toBe(2)
    expect((await payload.findGlobal({ slug: 'youtube-cache' })).lastError).toMatch(/fetch failed/)
    // Within 10 minutes: no new attempt.
    await getChannelVideos(payload, CHANNEL, { now: later + 5 * 60 * 1000, fetchImpl: feedDown })
    expect(calls).toBe(2)
    // After 10 minutes: tries again (still down, still served).
    expect(await getChannelVideos(payload, CHANNEL, { now: later + 11 * 60 * 1000, fetchImpl: feedDown })).toHaveLength(2)
    expect(calls).toBe(3)
  })

  it('returns an empty list (never throws) with no cache and YouTube down', async () => {
    expect(await getChannelVideos(payload, CHANNEL, { fetchImpl: feedDown })).toEqual([])
    expect(await getChannelVideos(payload, null, { fetchImpl: feedOk })).toEqual([])
  })

  it('ignores a cached list from another channel', async () => {
    await getChannelVideos(payload, CHANNEL, { fetchImpl: feedOk })
    resetYouTubeMemoryCache()
    expect(await getChannelVideos(payload, 'UCzzzzzzzzzzzzzzzzzzzzzz', { fetchImpl: feedDown })).toEqual([])
  })
})

describe('SiteSettings → YouTube channel lookup', () => {
  it('stores the ID from a /channel/ URL', async () => {
    const saved = await payload.updateGlobal({
      slug: 'site-settings',
      data: { youtube: { channelUrl: `https://www.youtube.com/channel/${CHANNEL}`, channelId: null } } as never,
      context: ctx,
    })
    expect(saved.youtube?.channelId).toBe(CHANNEL)
  })

  it('refuses a URL that is not a YouTube channel', async () => {
    await expect(
      payload.updateGlobal({
        slug: 'site-settings',
        data: { youtube: { channelUrl: 'https://example.com/@someone', channelId: null } } as never,
        context: ctx,
      }),
    ).rejects.toThrow(/youtube\.com channel URL|invalid/i)
  })

  it('clears the ID when the URL is removed', async () => {
    const saved = await payload.updateGlobal({
      slug: 'site-settings',
      data: { youtube: { channelUrl: '', channelId: CHANNEL } } as never,
      context: ctx,
    })
    expect(saved.youtube?.channelId).toBeNull()
  })
})
