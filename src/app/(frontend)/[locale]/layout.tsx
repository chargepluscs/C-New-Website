import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { notFound } from 'next/navigation'
import { hasLocale } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import React from 'react'

import { Assistant } from '@/components/assistant/assistant'
import { AnnouncementBar } from '@/components/layout/announcement-bar'
import { CookieConsent } from '@/components/layout/cookie-consent'
import { Footer } from '@/components/layout/footer'
import { Navbar } from '@/components/layout/navbar'
import { PromoPopup } from '@/components/layout/promo-popup'
import { WhatsAppFab } from '@/components/layout/whatsapp-fab'
import { JsonLd } from '@/components/seo/json-ld'
import { isRtl, routing } from '@/i18n/routing'
import { isIndexable, pageMetadata } from '@/lib/metadata'
import { getSettings } from '@/lib/settings'
import { absoluteUrl, site } from '@/lib/site'
import { siteGraph } from '@/lib/structured-data'

import '../globals.css'

// Self-hosted fonts (OFL) in src/fonts — builds need no network access to Google Fonts.
const inter = localFont({
  src: '../../../fonts/inter-latin-wght-normal.woff2',
  weight: '100 900',
  variable: '--font-inter',
  display: 'swap',
})
const instrumentSerif = localFont({
  src: '../../../fonts/instrument-serif-latin-400-italic.woff2',
  weight: '400',
  style: 'italic',
  variable: '--font-instrument-serif',
  display: 'swap',
})
const plexArabic = localFont({
  src: [
    { path: '../../../fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2', weight: '400' },
    { path: '../../../fonts/ibm-plex-sans-arabic-arabic-500-normal.woff2', weight: '500' },
    { path: '../../../fonts/ibm-plex-sans-arabic-arabic-700-normal.woff2', weight: '700' },
  ],
  variable: '--font-plex-arabic',
  display: 'swap',
  // Only Arabic pages use it; preloading would cost English mobile visitors ~70 KB.
  preload: false,
})

export const viewport: Viewport = {
  themeColor: '#07140b',
  colorScheme: 'dark light',
}

/*
 * ISR: pages render on their first request, are cached, and are purged when content changes in
 * the CMS (src/hooks/revalidate.ts) or after REVALIDATE_SECONDS. Nothing is prerendered at build
 * time, so the build never reads a database — a bundle built on a laptop can't bake in local
 * content — and a fresh deploy shows the server's own CMS content.
 */
export function generateStaticParams() {
  return []
}
export const dynamicParams = true
export const revalidate = 300 // keep in sync with REVALIDATE_SECONDS in src/lib/cms.ts

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await props.params
  // Unknown first segments with a dot (/llms.txt, /wp-login.php) skip the proxy and land here;
  // without this, Intl throws on the bad locale and the request fails with a 500 instead of a 404.
  if (!hasLocale(routing.locales, locale)) notFound()
  const t = await getTranslations({ locale, namespace: 'Meta' })
  // Page-level pageMetadata() adds canonical/hreflang, OG and Twitter per page; these are the
  // defaults for anything that doesn't (e.g. the 404).
  const defaults = pageMetadata({ locale, path: '', title: t('title'), description: t('description') })

  return {
    metadataBase: new URL(absoluteUrl('')),
    title: { default: t('title'), template: t('titleTemplate') },
    description: t('description'),
    applicationName: site.name,
    authors: [{ name: site.name, url: absoluteUrl('') }],
    creator: site.name,
    publisher: site.name,
    category: 'technology',
    // Stops iOS turning numbers (prices, years) into phone links; tel: links are explicit.
    formatDetection: { telephone: false, email: false, address: false },
    alternates: defaults.alternates,
    openGraph: defaults.openGraph,
    twitter: defaults.twitter,
    manifest: '/manifest.webmanifest',
    // Search Console / Bing Webmaster Tools ownership (set at build time on production).
    verification: {
      google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
      other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
        ? { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION }
        : undefined,
    },
    // Staging / pre-launch: keep out of search engines until go-live.
    robots: isIndexable()
      ? {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
            'max-video-preview': -1,
          },
        }
      : { index: false, follow: false },
  }
}

export default async function LocaleLayout(props: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await props.params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)

  const [t, tm, settings] = await Promise.all([
    getTranslations({ locale, namespace: 'Common' }),
    getTranslations({ locale, namespace: 'Meta' }),
    getSettings(locale),
  ])

  return (
    <html
      lang={locale}
      dir={isRtl(locale) ? 'rtl' : 'ltr'}
      className={`${inter.variable} ${instrumentSerif.variable} ${plexArabic.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Enables scroll-reveal hiding only when JS runs (content stays visible without JS). */}
        <script
          dangerouslySetInnerHTML={{
            __html: "document.documentElement.classList.add('js-reveal')",
          }}
        />
      </head>
      <body className="bg-forest-950 font-sans text-slate-700 antialiased">
        <a
          href="#main"
          className="sr-only z-[60] rounded-full bg-green-400 px-5 py-3 font-semibold text-forest-950 focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
        >
          {t('skipToContent')}
        </a>
        {/* Labels are resolved on the server and passed as props, and client navigation reads the
            locale from the URL (src/i18n/link.tsx), so no NextIntlClientProvider is needed. */}
        <CookieConsent locale={locale} />
        <AnnouncementBar locale={locale} />
        <Navbar locale={locale} />
        <main id="main" tabIndex={-1} className="outline-none">
          {props.children}
        </main>
        <Footer locale={locale} />
        <WhatsAppFab locale={locale} />
        <Assistant locale={locale} />
        <PromoPopup locale={locale} />
        <JsonLd data={siteGraph(locale, settings, tm('description'))} />
      </body>
    </html>
  )
}
