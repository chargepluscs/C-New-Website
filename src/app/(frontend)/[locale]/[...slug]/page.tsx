import type { Metadata } from 'next'
import { setRequestLocale } from 'next-intl/server'

import { RenderBlocks } from '@/components/blocks/render-blocks'
import { getPage } from '@/lib/cms'
import { pageMetadata } from '@/lib/metadata'
import { notFoundOrRedirect } from '@/lib/not-found'

type Props = { params: Promise<{ locale: string; slug: string[] }> }

/**
 * Block-built CMS pages at /{locale}/{slug}: About, Contact, Careers, Privacy, Terms and any
 * landing page. Any other path is checked against the CMS redirects, then 404s.
 */
export function generateStaticParams() {
  return []
}

const pageFor = async (slug: string[], locale: string) =>
  slug.length === 1 && slug[0] !== 'home' ? getPage(slug[0]!, locale) : null

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params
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
  setRequestLocale(locale)
  const page = await pageFor(slug, locale)
  if (!page) return notFoundOrRedirect(`/${locale}/${slug.join('/')}`)
  return <RenderBlocks blocks={page.layout} locale={locale} />
}
