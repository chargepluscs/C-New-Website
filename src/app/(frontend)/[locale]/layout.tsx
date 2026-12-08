import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { notFound } from 'next/navigation'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import React from 'react'

import { AnnouncementBar } from '@/components/layout/announcement-bar'
import { Footer } from '@/components/layout/footer'
import { Navbar } from '@/components/layout/navbar'
import { WhatsAppFab } from '@/components/layout/whatsapp-fab'
import { isRtl, routing } from '@/i18n/routing'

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
  const t = await getTranslations({ locale, namespace: 'Meta' })

  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'),
    title: { default: t('title'), template: t('titleTemplate') },
    description: t('description'),
    alternates: {
      canonical: `/${locale}`,
      languages: { en: '/en', ar: '/ar', 'x-default': '/en' },
    },
    // Staging / pre-launch: keep out of search engines until go-live.
    robots: process.env.SITE_INDEXABLE === 'true' ? undefined : { index: false, follow: false },
  }
}

export default async function LocaleLayout(props: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await props.params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)

  const t = await getTranslations({ locale, namespace: 'Common' })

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
        {/* Labels are resolved on the server and passed as props, so no message catalogue ships to the browser. */}
        <NextIntlClientProvider messages={null}>
          <AnnouncementBar locale={locale} />
          <Navbar locale={locale} />
          <main id="main" tabIndex={-1} className="outline-none">
            {props.children}
          </main>
          <Footer locale={locale} />
          <WhatsAppFab locale={locale} />
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
