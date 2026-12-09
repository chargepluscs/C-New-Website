import { watchUrl } from './ids'

/**
 * A video's public details from YouTube's oEmbed endpoint (no API key): its title and channel.
 * Throws with an editor-facing message when YouTube doesn't know the video or can't be reached.
 */
export async function fetchVideoInfo(
  videoId: string,
  { fetchImpl = fetch, timeoutMs = 8000 }: { fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<{ title: string; author: string }> {
  let res: Response
  try {
    res = await fetchImpl(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl(videoId))}`,
      { signal: AbortSignal.timeout(timeoutMs), cache: 'no-store' },
    )
  } catch {
    throw new Error('Could not reach YouTube to get the video title. Type a title, or try again.')
  }
  if (res.status === 400 || res.status === 404) throw new Error('YouTube has no public video at this link.')
  if (res.status === 401 || res.status === 403) {
    throw new Error('This video is private or can’t be embedded, so it can’t be shown on the site.')
  }
  if (!res.ok) throw new Error(`YouTube answered ${res.status}. Type a title, or try again.`)
  const data = (await res.json()) as { title?: string; author_name?: string }
  return { title: (data.title ?? '').trim(), author: (data.author_name ?? '').trim() }
}
