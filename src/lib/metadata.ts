import type { Metadata } from 'next'

import type { Media } from '@/payload-types'

import { mediaUrl } from './cms'

type Meta = { title?: string | null; description?: string | null; image?: number | Media | null }

/**
 * Per-page metadata: "{title} | Charge+" (template in the locale layout), description,
 * canonical and English/Arabic alternates for the same path. SEO-plugin fields win when set.
 */
export function pageMetadata({
  locale,
  path,
  title,
  description,
  meta,
  image,
}: {
  locale: string
  /** Path without the locale, starting with / ('' for the homepage). */
  path: string
  title?: string | null
  description?: string | null
  meta?: Meta | null
  image?: number | Media | null
}): Metadata {
  const metaImage = mediaUrl(meta?.image ?? image ?? null, 'hero')
  const desc = meta?.description || description || undefined
  return {
    // An SEO-plugin title is already complete ("… | Charge+"), so skip the template.
    title: meta?.title ? { absolute: meta.title } : (title ?? undefined),
    // Omitted (not undefined) when empty, so the layout's description still applies.
    ...(desc ? { description: desc } : {}),
    alternates: {
      canonical: `/${locale}${path}`,
      languages: { en: `/en${path}`, ar: `/ar${path}`, 'x-default': `/en${path}` },
    },
    openGraph: {
      type: 'website',
      locale: locale === 'ar' ? 'ar_EG' : 'en_US',
      url: `/${locale}${path}`,
      siteName: 'Charge+',
      title: meta?.title || title || undefined,
      description: desc,
      images: metaImage ? [{ url: metaImage }] : undefined,
    },
  }
}
