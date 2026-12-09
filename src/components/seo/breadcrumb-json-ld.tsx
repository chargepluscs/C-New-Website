import { getLocale } from 'next-intl/server'

import { breadcrumbList, type Crumb } from '@/lib/structured-data'

import { JsonLd } from './json-ld'

/** BreadcrumbList for the visible breadcrumbs (rendered by PageHero). */
export async function BreadcrumbJsonLd({ crumbs }: { crumbs: Crumb[] }) {
  if (crumbs.length < 2) return null
  const locale = await getLocale()
  return <JsonLd data={breadcrumbList(locale, crumbs)} />
}
