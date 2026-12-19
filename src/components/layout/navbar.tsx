import { getTranslations } from 'next-intl/server'

import { getHeader, getProductCategories, getServices } from '@/lib/cms'
import { isCareersHref, isVideosHref, routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'
import type { Header } from '@/payload-types'

import { NavbarClient, type NavGroup, type NavLink } from './navbar-client'

type Item = NonNullable<Header['navItems']>[number]

/** Slug of the service the client portal link is listed under in the Services menu. */
const PORTAL_AFTER_SERVICE = 'maintenance'

/** Server wrapper: resolves labels and menu data so no message catalogue ships to the browser. */
export async function Navbar({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'Common' })
  const [header, services, categories, settings] = await Promise.all([
    getHeader(locale).catch(() => null),
    getServices(locale).catch(() => []),
    getProductCategories(locale).catch(() => []),
    getSettings(locale),
  ])

  // "industries" is a retired submenu value (kept in the DB enum): it now renders as a plain link.
  // The client portal sits in the Services menu, just under Hardware & Software Maintenance.
  const portal: NavLink | null =
    header?.showClientPortal === false
      ? null
      : { label: t('nav.clientPortal'), href: settings.clientPortalUrl, sub: true }
  const submenus: Partial<Record<NonNullable<Item['submenu']>, NavLink[]>> = {
    services: services.flatMap((s) => {
      const link: NavLink = { label: s.title, href: routes.service(s.slug) }
      return portal && s.slug === PORTAL_AFTER_SERVICE ? [link, portal] : [link]
    }),
    // Main categories only (hidden ones are not readable by the public); subcategories are on their pages.
    products: categories
      .filter((c) => !c.parent)
      .map((c) => ({ label: c.title, href: routes.productCategory(c.slug) })),
  }

  // Default menu (used while the Header global is empty).
  const defaults: Item[] = [
    {
      label: t('nav.services'),
      href: routes.services,
      submenu: 'services',
      allLabel: t('nav.allServices'),
    },
    { label: t('nav.dprs'), href: routes.dprs },
    {
      label: t('nav.products'),
      href: routes.products,
      submenu: 'products',
      allLabel: t('nav.allProducts'),
    },
    { label: t('nav.plans'), href: routes.plans },
    { label: t('nav.caseStudies'), href: routes.caseStudies },
    { label: t('nav.insights'), href: routes.insights },
    { label: t('nav.contact'), href: routes.contact },
  ]
  const source = header?.navItems?.length ? header.navItems : defaults

  const shown = source.filter(
    (i) =>
      (settings.showCareers || !isCareersHref(i.href)) && (settings.youtube.enabled || !isVideosHref(i.href)),
  )
  const items: (NavLink | NavGroup)[] = shown.map((item) => {
    const children = item.submenu && item.submenu !== 'none' ? submenus[item.submenu] : null
    return children?.length
      ? { label: item.label, href: item.href, allLabel: item.allLabel || item.label, children }
      : { label: item.label, href: item.href }
  })

  return (
    <NavbarClient
      items={items}
      cta={{
        label: header?.cta?.label || t('cta.assessment'),
        href: header?.cta?.href || routes.assessment,
      }}
      labels={{
        home: t('homeLabel'),
        open: t('openMenu'),
        close: t('closeMenu'),
        nav: t('mainNav'),
        lang: t('switchLanguage'),
        langLabel: t('switchLanguageLabel'),
        external: t('externalLink'),
      }}
    />
  )
}
