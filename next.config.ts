import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'
import path from 'path'
import { fileURLToPath } from 'url'

import { securityHeaderRules } from './src/lib/security-headers'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')

const nextConfig: NextConfig = {
  // Self-contained server bundle (server.js + traced node_modules) for cPanel / Passenger.
  output: 'standalone',
  poweredByHeader: false,
  // Pages render on the server, not at build time, so bake this in: otherwise production would send
  // `noindex` unless cPanel also had the variable.
  env: { SITE_INDEXABLE: process.env.SITE_INDEXABLE === 'true' ? 'true' : 'false' },
  // `next dev` only: let other computers on the office network open the dev server by IP
  // (e.g. http://192.168.1.55:3000). Without this Next blocks its dev scripts for any host but
  // localhost, React never starts, and every scroll-reveal section stays invisible.
  // *.trycloudflare.com: Cloudflare quick tunnels for remote test access to the dev server.
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*', '*.local', '*.trycloudflare.com'],
  // Old Laravel site video URLs (§8.1 D).
  redirects: async () => [
    { source: '/youtube-videos/:id*', destination: '/en/videos', permanent: true },
    { source: '/:locale(en|ar)/youtube-videos/:id*', destination: '/:locale/videos', permanent: true },
    // Industry pages were removed: an industry is now a badge and filter on the case studies.
    { source: '/industries', destination: '/en/case-studies', permanent: true },
    { source: '/industries/:slug', destination: '/en/case-studies?industry=:slug', permanent: true },
    { source: '/:locale(en|ar)/industries', destination: '/:locale/case-studies', permanent: true },
    {
      source: '/:locale(en|ar)/industries/:slug',
      destination: '/:locale/case-studies?industry=:slug',
      permanent: true,
    },
  ],
  images: {
    localPatterns: [{ pathname: '/api/media/file/**' }, { pathname: '/brand/**' }],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

const config = withPayload(withNextIntl(nextConfig), { devBundleServerPackages: false })

// Payload adds `Accept-CH` / `Critical-CH: Sec-CH-Prefers-Color-Scheme` to every path (for the
// admin theme). On public pages Critical-CH makes browsers re-request the document once (~600 ms on
// mobile), so scope those headers to the admin.
const payloadHeaders = config.headers
config.headers = async () => [
  ...((await payloadHeaders?.()) ?? []).map((rule) =>
    rule.source === '/:path*' && rule.headers.some((h) => h.key === 'Critical-CH')
      ? { ...rule, source: '/admin/:path*' }
      : rule,
  ),
  // HSTS, CSP, frame and referrer rules (src/lib/security-headers.ts, docs/CLOUDFLARE.md).
  ...securityHeaderRules(),
]

export default config
