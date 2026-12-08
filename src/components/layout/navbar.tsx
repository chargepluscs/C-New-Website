import { getTranslations } from 'next-intl/server'

import { industries, services } from '@/content/home'
import { routes } from '@/lib/routes'
import { site } from '@/lib/site'

import { NavbarClient, type NavGroup, type NavLink } from './navbar-client'

/** Server wrapper: resolves all labels so no message catalogue ships to the browser. */
export async function Navbar({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'Common' })
  const ts = await getTranslations({ locale, namespace: 'Services.items' })
  const ti = await getTranslations({ locale, namespace: 'Industries.items' })

  const items: (NavLink | NavGroup)[] = [
    {
      label: t('nav.services'),
      href: routes.services,
      allLabel: t('nav.allServices'),
      children: services.map((s) => ({ label: ts(`${s.id}.title`), href: routes.service(s.id) })),
    },
    {
      label: t('nav.industries'),
      href: routes.industries,
      allLabel: t('nav.allIndustries'),
      children: industries.map((i) => ({
        label: ti(`${i.id}.title`),
        href: routes.industry(i.id),
      })),
    },
    { label: t('nav.plans'), href: routes.plans },
    { label: t('nav.caseStudies'), href: routes.caseStudies },
    { label: t('nav.insights'), href: routes.insights },
  ]

  return (
    <NavbarClient
      items={items}
      portal={{ label: t('nav.clientPortal'), href: site.clientPortalUrl }}
      cta={{ label: t('cta.assessment'), href: routes.assessment }}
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
