import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { hasLocale } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { defaultHomeLayout, RenderBlocks } from '@/components/blocks/render-blocks'
import { routing } from '@/i18n/routing'
import { getPage } from '@/lib/cms'
import { pageMetadata } from '@/lib/metadata'

type Props = { params: Promise<{ locale: string }> }

/** The "home" page from the CMS (plan §6 sections as blocks); a default layout if it's missing. */
async function loadHome(locale: string) {
  try {
    return await getPage('home', locale)
  } catch {
    return null
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  const page = await loadHome(locale)
  const t = await getTranslations({ locale, namespace: 'Meta' })
  const meta = pageMetadata({
    locale,
    path: '',
    title: t('title'),
    description: t('description'),
    meta: page?.meta,
  })
  // The homepage title is already complete ("Charge+ | …"), so skip the template.
  return { ...meta, title: page?.meta?.title ? meta.title : { absolute: t('title') } }
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params
  // /llms.txt, /wp-login.php…: dotted paths skip the proxy and arrive here as a "locale". The
  // layout checks too, but in production it renders alongside the page, whose Intl formatting
  // would throw (500) on the bad locale first.
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const page = await loadHome(locale)
  return (
    <RenderBlocks blocks={page?.layout?.length ? page.layout : defaultHomeLayout} locale={locale} />
  )
}
