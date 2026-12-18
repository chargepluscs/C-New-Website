import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { hasLocale } from 'next-intl'
import { setRequestLocale } from 'next-intl/server'

import { RenderBlocks } from '@/components/blocks/render-blocks'
import { routing } from '@/i18n/routing'
import { getPage } from '@/lib/cms'
import { pageMetadata } from '@/lib/metadata'
import { notFoundOrRedirect } from '@/lib/not-found'
import { getSettings } from '@/lib/settings'

type Props = { params: Promise<{ locale: string; slug: string[] }> }

/**
 * Block-built CMS pages at /{locale}/{slug}: About, Contact, Careers (only while switched on in
 * SiteSettings), Privacy, Terms and any landing page. Any other path is checked against the CMS redirects, then 404s.
 */
export function generateStaticParams() {
  return []
}

const pageFor = async (slug: string[], locale: string) =>
  slug.length === 1 && slug[0] !== 'home' ? getPage(slug[0]!, locale) : null

/** The careers page exists only while SiteSettings → "Show careers page" is on. */
const hiddenCareers = async (slug: string[], locale: string) =>
  slug[0] === 'careers' && !(await getSettings(locale)).showCareers

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  if (await hiddenCareers(slug, locale)) return {}
  const page = await pageFor(slug, locale)
  if (!page) return {}
  return pageMetadata({
    locale,
    path: `/${page.slug}`,
    title: page.title,
    meta: page.meta,
    noindex: Boolean(page.isPlaceholder),
  })
}

export default async function CmsPage({ params }: Props) {
  const { locale, slug } = await params
  // Bad "locale" from a dotted first segment (see the home page): a plain 404.
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  if (await hiddenCareers(slug, locale)) notFound()
  const page = await pageFor(slug, locale)
  if (!page) return notFoundOrRedirect(`/${locale}/${slug.join('/')}`)
  return <RenderBlocks blocks={page.layout} locale={locale} />
}
