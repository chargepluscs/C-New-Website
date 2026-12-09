/**
 * schema.org builders. Everything links back to one Organization node (`orgId`) so search
 * engines merge the pages into a single entity. URLs are absolute (NEXT_PUBLIC_SERVER_URL).
 */
import type { Settings } from './settings'
import { absoluteUrl, site } from './site'

export const orgId = () => absoluteUrl('/#organization')
export const websiteId = () => absoluteUrl('/#website')

/** Areas served: Egypt, Saudi Arabia, UAE. */
const areaServed = ['EG', 'SA', 'AE'].map((c) => ({ '@type': 'Country', name: c }))

/** Real profile URLs only (the LinkedIn fallback is a bare linkedin.com placeholder). */
const sameAs = (settings: Settings) =>
  Object.values(settings.socials).filter((u) => {
    try {
      return new URL(u).pathname.replace(/\/$/, '') !== ''
    } catch {
      return false
    }
  })

/** Organization + one ProfessionalService per office + WebSite, for the locale layout. */
export function siteGraph(locale: string, settings: Settings, description: string) {
  const offices = settings.offices.map((o, i) => ({
    '@type': 'ProfessionalService',
    '@id': absoluteUrl(`/#office-${i + 1}`),
    name: `${site.name} ${o.city}`,
    parentOrganization: { '@id': orgId() },
    url: absoluteUrl(`/${locale}`),
    image: absoluteUrl('/brand/logo-legacy.png'),
    telephone: o.phone || settings.phones[0],
    email: settings.email,
    address: {
      '@type': 'PostalAddress',
      addressLocality: o.city,
      ...(o.address ? { streetAddress: o.address } : {}),
    },
    geo: { '@type': 'GeoCoordinates', latitude: o.lat, longitude: o.lon },
    ...(o.mapUrl ? { hasMap: o.mapUrl } : {}),
    areaServed,
  }))

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': orgId(),
        name: site.name,
        url: absoluteUrl(''),
        logo: { '@type': 'ImageObject', url: absoluteUrl('/brand/logo-legacy.png') },
        description,
        email: settings.email,
        telephone: settings.phones[0],
        sameAs: sameAs(settings),
        areaServed,
        contactPoint: [
          {
            '@type': 'ContactPoint',
            contactType: 'customer service',
            telephone: settings.phones[0],
            email: settings.email,
            areaServed: ['EG', 'SA', 'AE'],
            availableLanguage: ['English', 'Arabic'],
          },
        ],
        ...(offices.length ? { department: offices.map((o) => ({ '@id': o['@id'] })) } : {}),
      },
      ...offices,
      {
        '@type': 'WebSite',
        '@id': websiteId(),
        url: absoluteUrl(''),
        name: site.name,
        inLanguage: ['en', 'ar'],
        publisher: { '@id': orgId() },
      },
    ],
  }
}

export type Crumb = { label: string; href?: string }

/** BreadcrumbList from PageHero crumbs (hrefs are locale-less; the last crumb is the page). */
export function breadcrumbList(locale: string, crumbs: Crumb[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.label,
      ...(c.href && !c.href.includes('#')
        ? { item: absoluteUrl(`/${locale}${c.href === '/' ? '' : c.href}`) }
        : {}),
    })),
  }
}

/** A service offered by the organization. */
export function serviceSchema(opts: {
  locale: string
  path: string
  name: string
  description?: string | null
  image?: string | null
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: opts.name,
    ...(opts.description ? { description: opts.description } : {}),
    url: absoluteUrl(`/${opts.locale}${opts.path}`),
    ...(opts.image ? { image: absoluteUrl(opts.image) } : {}),
    serviceType: opts.name,
    provider: { '@id': orgId() },
    areaServed,
    inLanguage: opts.locale,
  }
}

/** Article (insights, case studies). */
export function articleSchema(opts: {
  locale: string
  path: string
  headline: string
  description?: string | null
  image?: string | null
  datePublished?: string | null
  dateModified?: string | null
  author?: string | null
}) {
  const url = absoluteUrl(`/${opts.locale}${opts.path}`)
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: opts.headline.slice(0, 110),
    ...(opts.description ? { description: opts.description } : {}),
    url,
    mainEntityOfPage: url,
    image: absoluteUrl(opts.image ?? `/${opts.locale}/og`),
    ...(opts.datePublished ? { datePublished: opts.datePublished } : {}),
    ...(opts.dateModified ? { dateModified: opts.dateModified } : {}),
    author: opts.author
      ? { '@type': 'Person', name: opts.author }
      : { '@type': 'Organization', '@id': orgId(), name: site.name },
    publisher: { '@id': orgId() },
    inLanguage: opts.locale,
  }
}
