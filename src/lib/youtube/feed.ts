import { isChannelId } from './ids'

/**
 * The channel's public Atom feed (no API key; the latest 15 uploads), parsed without an XML
 * dependency: the feed's shape is fixed and simple.
 */

export type FeedVideo = {
  id: string
  title: string
  description: string
  published: string
  thumbnail: string
  views?: number
}

const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, '&')
    .trim()

const tag = (xml: string, name: string) => {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`))
  return m ? decode(m[1]) : ''
}
const attr = (xml: string, name: string, a: string) => {
  const m = xml.match(new RegExp(`<${name}\\s[^>]*?${a}="([^"]*)"`))
  return m ? decode(m[1]) : ''
}

/** Videos in a feed, newest first. Throws when the text isn't a YouTube feed. */
export function parseFeed(xml: string): FeedVideo[] {
  if (!/<feed[\s>]/.test(xml)) throw new Error('Not a YouTube feed')
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? []
  return entries
    .map((e) => {
      const id = tag(e, 'yt:videoId')
      const views = Number(attr(e, 'media:statistics', 'views'))
      return {
        id,
        title: tag(e, 'title'),
        description: tag(e, 'media:description'),
        published: tag(e, 'published'),
        thumbnail: attr(e, 'media:thumbnail', 'url') || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        ...(Number.isFinite(views) && views > 0 ? { views } : {}),
      }
    })
    .filter((v) => /^[\w-]{11}$/.test(v.id))
    .sort((a, b) => b.published.localeCompare(a.published))
}

/** Fetches and parses the feed; throws on any failure (network, status, timeout, bad XML). */
export async function fetchFeed(
  channelId: string,
  { fetchImpl = fetch, timeoutMs = 5000 }: { fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<FeedVideo[]> {
  if (!isChannelId(channelId)) throw new Error(`Invalid channel ID: ${channelId}`)
  const res = await fetchImpl(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: { accept: 'application/atom+xml' },
    // Runs while public pages render. 'no-store' would switch an ISR page to dynamic at runtime
    // and Next answers 500 ("Page changed from static to dynamic"). Hourly, like videos.ts.
    next: { revalidate: 3600 },
  })
  if (!res.ok) throw new Error(`YouTube feed returned ${res.status}`)
  return parseFeed(await res.text())
}
