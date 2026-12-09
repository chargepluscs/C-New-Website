import type { MetadataRoute } from 'next'

import { absoluteUrl } from '@/lib/site'

/** Staging / pre-launch: block everything until SITE_INDEXABLE=true (baked in at build time). */
export default function robots(): MetadataRoute.Robots {
  if (process.env.SITE_INDEXABLE !== 'true') {
    return { rules: { userAgent: '*', disallow: '/' } }
  }
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // /en/og and /ar/og are share images: crawlable so link previews work.
      disallow: ['/admin', '/api', '/healthz'],
    },
    sitemap: absoluteUrl('/sitemap.xml'),
    host: absoluteUrl(''),
  }
}
