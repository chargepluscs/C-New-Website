import type { MetadataRoute } from 'next'

/** Staging / pre-launch: block everything until SITE_INDEXABLE=true (baked in at build time). */
export default function robots(): MetadataRoute.Robots {
  if (process.env.SITE_INDEXABLE !== 'true') {
    return { rules: { userAgent: '*', disallow: '/' } }
  }
  return { rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api'] } }
}
