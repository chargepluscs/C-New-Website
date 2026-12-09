/**
 * Who is calling: the visitor's IP (for rate limits and lead records) and country (for
 * country-specific WhatsApp numbers). Behind Cloudflare the TCP peer is a Cloudflare edge server,
 * so the real values come from Cloudflare's headers.
 *
 * Those headers are trusted only when BEHIND_CLOUDFLARE=true, and that must only be set once the
 * origin refuses traffic that doesn't come through Cloudflare (docs/CLOUDFLARE.md, step 6).
 * Otherwise anyone could send a fake CF-Connecting-IP straight to the server.
 */

type HeaderSource = Pick<Headers, 'get'>

const behindCloudflare = () => process.env.BEHIND_CLOUDFLARE === 'true'

export function clientIp(headers: HeaderSource, trustCloudflare = behindCloudflare()): string | null {
  if (trustCloudflare) {
    const cf = headers.get('cf-connecting-ip')?.trim()
    if (cf) return cf
  }
  // Apache/Passenger on cPanel appends the peer to X-Forwarded-For; its first entry is the client.
  const xff = headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return xff || headers.get('x-real-ip')?.trim() || null
}

/** ISO 3166 alpha-2 country from Cloudflare, or null (unknown "XX" and Tor "T1" included). */
export function visitorCountry(
  headers: HeaderSource,
  trustCloudflare = behindCloudflare(),
): string | null {
  if (!trustCloudflare) return null
  const c = headers.get('cf-ipcountry')?.trim().toUpperCase()
  return c && /^[A-Z]{2}$/.test(c) && c !== 'XX' && c !== 'T1' ? c : null
}
