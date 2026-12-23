/**
 * HTTP security headers, applied in next.config.ts. The site sits behind Cloudflare (free plan),
 * which adds DDoS protection, WAF rules and bot checks in front; these headers protect the browser
 * side. Cloudflare setup steps: docs/CLOUDFLARE.md.
 *
 * Third-party origins allowed by the Content Security Policy:
 * - challenges.cloudflare.com: Turnstile (form spam protection)
 * - static.cloudflareinsights.com / cloudflareinsights.com: Cloudflare Web Analytics beacon
 * - youtube-nocookie.com: embedded videos (player loads on click); i.ytimg.com: their thumbnails
 * Add analytics origins (GTM, Meta Pixel, Clarity) here when the consent banner lands.
 */

const isDev = process.env.NODE_ENV !== 'production'
const isHttps = (process.env.NEXT_PUBLIC_SERVER_URL || '').startsWith('https://')

export function contentSecurityPolicy(dev = isDev, https = isHttps): string {
  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    // 'unsafe-inline' is needed for Next.js's inline bootstrap scripts on prerendered pages
    // (nonces would force every page to render per request). Dev also needs eval for hot reload.
    'script-src': [
      "'self'",
      "'unsafe-inline'",
      ...(dev ? ["'unsafe-eval'"] : []),
      'https://challenges.cloudflare.com',
      'https://static.cloudflareinsights.com',
    ],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'blob:', 'https://i.ytimg.com'],
    'font-src': ["'self'", 'data:'],
    'connect-src': [
      "'self'",
      'https://cloudflareinsights.com',
      'https://challenges.cloudflare.com',
      ...(dev ? ['ws:', 'wss:'] : []),
    ],
    'frame-src': [
      "'self'",
      'https://challenges.cloudflare.com',
      'https://www.youtube-nocookie.com',
    ],
    'frame-ancestors': ["'self'"],
    'form-action': ["'self'"],
    'base-uri': ["'self'"],
    'object-src': ["'none'"],
  }
  const policy = Object.entries(directives).map(([k, v]) => `${k} ${v.join(' ')}`)
  if (https) policy.push('upgrade-insecure-requests')
  return policy.join('; ')
}

type Header = { key: string; value: string }

/** Headers for every response, the admin included. */
export function baseSecurityHeaders(https = isHttps): Header[] {
  return [
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    {
      key: 'Permissions-Policy',
      value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
    },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
    // One year, no preload: preloading is hard to undo, so decide on it after launch.
    ...(https ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }] : []),
  ]
}

/** Rules for next.config.ts `headers()`. The CSP skips /admin: Payload's admin loads its own assets. */
export function securityHeaderRules() {
  return [
    { source: '/:path*', headers: baseSecurityHeaders() },
    {
      // Claude's sign-in page (src/lib/mcp-oauth/page.ts sets its own CSP). Claude may open it in a
      // popup and wait for it to come back, which COOP same-origin would cut off.
      source: '/api/mcp-oauth/authorize',
      headers: [
        { key: 'Cross-Origin-Opener-Policy', value: 'unsafe-none' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'no-referrer' },
      ],
    },
    {
      source: '/((?!admin|api).*)',
      headers: [{ key: 'Content-Security-Policy', value: contentSecurityPolicy() }],
    },
  ]
}
