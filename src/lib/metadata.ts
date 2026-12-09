import type { Metadata } from 'next'

import type { Media } from '@/payload-types'

import { mediaUrl } from './cms'
import { site } from './site'

type Meta = { title?: string | null; description?: string | null; image?: number | Media | null }

const ogLocale = (locale: string) => (locale === 'ar' ? 'ar_EG' : 'en_US')

/** True only on the production build after go-live (baked in at build time). */
export const isIndexable = () => process.env.SITE_INDEXABLE === 'true'

/** Generated 1200×630 brand card (src/app/(frontend)/[locale]/og/route.tsx). */
export const ogImageUrl = (locale: string, title?: string | null) =>
  // The card can't render Arabic text (see the route), so Arabic pages share one cached image.
  `/${locale}/og${title && locale !== 'ar' ? `?title=${encodeURIComponent(title.slice(0, 120))}` : ''}`

/**
 * Per-page metadata: "{title} | Charge+" (template in the locale layout), description,
 * canonical, English/Arabic alternates (hreflang), Open Graph and Twitter cards. SEO-plugin
 * fields win when set; pages without an image get the generated brand card.
 */
export function pageMetadata({
  locale,
  path,
  title,
  description,
  meta,
  image,
  type = 'website',
  noindex = false,
}: {
  locale: string
  /** Path without the locale, starting with / ('' for the homepage). */
  path: string
  title?: string | null
  description?: string | null
  meta?: Meta | null
  image?: number | Media | null
  type?: 'website' | 'article'
  /** Keep this page out of search results (e.g. PLACEHOLDER content). */
  noindex?: boolean
}): Metadata {
  const desc = meta?.description || description || undefined
  const shareTitle = meta?.title || title || undefined
  // The homepage gets the plain brand card (its title already starts with "Charge+").
  const imageUrl =
    mediaUrl(meta?.image ?? image ?? null, 'hero') ?? ogImageUrl(locale, path ? title : null)
  const images = [{ url: imageUrl, width: 1200, height: 630, alt: shareTitle ?? site.name }]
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
      type,
      locale: ogLocale(locale),
      alternateLocale: [ogLocale(locale === 'ar' ? 'en' : 'ar')],
      url: `/${locale}${path}`,
      siteName: site.name,
      title: shareTitle,
      description: desc,
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title: shareTitle,
      description: desc,
      images: [imageUrl],
    },
    ...(noindex && isIndexable() ? { robots: { index: false, follow: true } } : {}),
  }
}
