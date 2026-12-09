import { channelIdFromHtml, channelIdFromUrl } from './ids'

/**
 * The channel ID behind a channel URL: read from the URL (/channel/UC…) or, for @handle and /c/
 * URLs, from the channel page. Throws with an editor-facing message when it can't.
 */
export async function resolveChannelId(
  url: string,
  { fetchImpl = fetch, timeoutMs = 8000 }: { fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<string> {
  const direct = channelIdFromUrl(url)
  if (direct) return direct
  let page: URL
  try {
    page = new URL(url.trim().startsWith('http') ? url.trim() : `https://${url.trim()}`)
  } catch {
    throw new Error('This is not a valid URL.')
  }
  if (!/(^|\.)youtube\.com$/.test(page.hostname)) {
    throw new Error('Paste a youtube.com channel URL, e.g. https://www.youtube.com/@ChargePlus-cpcs')
  }
  let res: Response
  try {
    res = await fetchImpl(page.toString(), {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { 'accept-language': 'en', 'user-agent': 'Mozilla/5.0 (compatible; ChargePlusSite/1.0)' },
      cache: 'no-store',
    })
  } catch {
    throw new Error('Could not reach YouTube to look up the channel. Try again, or paste the /channel/UC… URL.')
  }
  if (res.status === 404) throw new Error('YouTube has no channel at this URL.')
  if (!res.ok) throw new Error(`YouTube answered ${res.status}. Try again, or paste the /channel/UC… URL.`)
  const id = channelIdFromHtml(await res.text())
  if (!id) throw new Error('Could not find the channel ID on that page. Paste the /channel/UC… URL instead.')
  return id
}
