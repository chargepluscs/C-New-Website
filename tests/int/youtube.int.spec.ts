import { readFileSync } from 'node:fs'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

import { fetchFeed, parseFeed } from '@/lib/youtube/feed'
import { channelIdFromHtml, channelIdFromUrl, videoIdFromUrl } from '@/lib/youtube/ids'

/** §8.1 D: YouTube URL parsing and the channel feed reader, against a saved sample feed. */
const sample = readFileSync(path.resolve(__dirname, '../fixtures/youtube-feed.xml'), 'utf8')
const CHANNEL = 'UCabcdefghijklmnopqrstuv'

describe('videoIdFromUrl', () => {
  it.each([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s', 'dQw4w9WgXcQ'],
    ['https://youtu.be/dQw4w9WgXcQ?si=abc', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/shorts/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['m.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://example.com/watch?v=dQw4w9WgXcQ', null],
    ['https://www.youtube.com/@ChargePlus-cpcs', null],
    ['', null],
  ])('%s → %s', (url, id) => {
    expect(videoIdFromUrl(url)).toBe(id)
  })
})

describe('channel IDs', () => {
  it('reads /channel/ URLs and bare IDs', () => {
    expect(channelIdFromUrl(`https://www.youtube.com/channel/${CHANNEL}/videos`)).toBe(CHANNEL)
    expect(channelIdFromUrl(CHANNEL)).toBe(CHANNEL)
    expect(channelIdFromUrl('https://www.youtube.com/@ChargePlus-cpcs')).toBeNull()
  })

  it('finds the ID in a channel page', () => {
    expect(channelIdFromHtml(`<html><link rel="canonical" href="https://www.youtube.com/channel/${CHANNEL}"></html>`)).toBe(CHANNEL)
    expect(channelIdFromHtml(`{"metadata":{"externalId":"${CHANNEL}"}}`)).toBe(CHANNEL)
    expect(channelIdFromHtml('<html>nothing here</html>')).toBeNull()
  })
})

describe('parseFeed', () => {
  const videos = parseFeed(sample)

  it('reads entries newest first and skips invalid ones', () => {
    expect(videos.map((v) => v.id)).toEqual(['BBBBBBBBBB2', 'AAAAAAAAAA1'])
  })

  it('decodes titles, descriptions, thumbnails and views', () => {
    expect(videos[1]).toEqual({
      id: 'AAAAAAAAAA1',
      title: 'Older video: network cabling & racks',
      description: 'How we cable a server room.\nSecond line <with> symbols.',
      published: '2026-10-01T09:00:00+00:00',
      thumbnail: 'https://i2.ytimg.com/vi/AAAAAAAAAA1/hqdefault.jpg',
      views: 1234,
    })
    expect(videos[0].title).toBe('شرح كاميرات المراقبة')
    expect(videos[0].views).toBeUndefined()
  })

  it('rejects text that is not a feed', () => {
    expect(() => parseFeed('<html>Sorry</html>')).toThrow(/Not a YouTube feed/)
  })
})

describe('fetchFeed', () => {
  const fake = (body: string, status = 200) =>
    (async () => new Response(body, { status })) as unknown as typeof fetch

  it('fetches and parses', async () => {
    expect((await fetchFeed(CHANNEL, { fetchImpl: fake(sample) })).length).toBe(2)
  })

  it('throws on HTTP errors, network errors and bad channel IDs', async () => {
    await expect(fetchFeed(CHANNEL, { fetchImpl: fake('', 404) })).rejects.toThrow(/404/)
    const down = (async () => {
      throw new TypeError('fetch failed')
    }) as unknown as typeof fetch
    await expect(fetchFeed(CHANNEL, { fetchImpl: down })).rejects.toThrow(/fetch failed/)
    await expect(fetchFeed('nope', { fetchImpl: fake(sample) })).rejects.toThrow(/Invalid channel ID/)
  })
})

describe('fetchVideoInfo (oEmbed)', () => {
  const reply = (body: unknown, status = 200) =>
    (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch

  it('returns the title and channel', async () => {
    const { fetchVideoInfo } = await import('@/lib/youtube/oembed')
    expect(await fetchVideoInfo('dQw4w9WgXcQ', { fetchImpl: reply({ title: ' A title ', author_name: 'Charge+' }) })).toEqual({
      title: 'A title',
      author: 'Charge+',
    })
  })

  it('explains unknown, private and unreachable videos', async () => {
    const { fetchVideoInfo } = await import('@/lib/youtube/oembed')
    await expect(fetchVideoInfo('dQw4w9WgXcQ', { fetchImpl: reply({}, 404) })).rejects.toThrow(/no public video/)
    await expect(fetchVideoInfo('dQw4w9WgXcQ', { fetchImpl: reply({}, 401) })).rejects.toThrow(/private/)
    const down = (async () => {
      throw new TypeError('fetch failed')
    }) as unknown as typeof fetch
    await expect(fetchVideoInfo('dQw4w9WgXcQ', { fetchImpl: down })).rejects.toThrow(/Could not reach YouTube/)
  })
})
