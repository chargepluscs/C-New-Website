/** YouTube URL helpers (§8.1 D). Pure functions: safe in the browser, the server and tests. */

const VIDEO_ID = /^[\w-]{11}$/
const CHANNEL_ID = /^UC[\w-]{22}$/

/** The 11-character video ID from any YouTube URL form, or a bare ID; null when there is none. */
export function videoIdFromUrl(input: string | null | undefined): string | null {
  const raw = String(input ?? '').trim()
  if (VIDEO_ID.test(raw)) return raw
  let url: URL
  try {
    url = new URL(raw.startsWith('http') ? raw : `https://${raw}`)
  } catch {
    return null
  }
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, '')
  let id: string | null = null
  if (host === 'youtu.be') id = url.pathname.slice(1).split('/')[0]
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const [, kind, value] = url.pathname.split('/')
    id = kind === 'watch' ? url.searchParams.get('v') : ['shorts', 'embed', 'live', 'v'].includes(kind) ? value : null
  }
  return id && VIDEO_ID.test(id) ? id : null
}

/** A channel ID written in the URL itself (/channel/UC…), if any. */
export function channelIdFromUrl(input: string | null | undefined): string | null {
  const m = String(input ?? '').match(/\/channel\/(UC[\w-]{22})/)
  return m ? m[1] : CHANNEL_ID.test(String(input ?? '').trim()) ? String(input).trim() : null
}

/** The channel ID in a channel page's HTML (for @handle and /c/ URLs). */
export function channelIdFromHtml(html: string): string | null {
  const patterns = [
    /<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[\w-]{22})"/,
    /<meta itemprop="(?:channelId|identifier)" content="(UC[\w-]{22})"/,
    /"(?:externalId|channelId)":"(UC[\w-]{22})"/,
    /youtube\.com\/feeds\/videos\.xml\?channel_id=(UC[\w-]{22})/,
  ]
  for (const p of patterns) {
    const m = html.match(p)
    if (m) return m[1]
  }
  return null
}

export const isChannelId = (v: string | null | undefined) => CHANNEL_ID.test(String(v ?? ''))

export const thumbnailUrl = (id: string, size: 'hq' | 'mq' | 'maxres' = 'hq') =>
  `https://i.ytimg.com/vi/${id}/${size}default.jpg`
export const embedUrl = (id: string) => `https://www.youtube-nocookie.com/embed/${id}`
export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`
export const feedUrl = (channelId: string) =>
  `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`
