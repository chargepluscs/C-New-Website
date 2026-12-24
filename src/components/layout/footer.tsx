import { Mail, MapPin, Phone } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'

import { Logo } from '@/components/brand/logo'
import { socialIcons, socialLabels, WhatsAppIcon } from '@/components/icons/social'
import { CookieSettingsButton } from '@/components/layout/cookie-settings-button'
import { Container } from '@/components/ui/container'
import { SmartLink } from '@/components/ui/smart-link'
import { Link } from '@/i18n/navigation'
import { getFooter, getServices } from '@/lib/cms'
import { isCareersHref, isVideosHref, routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'
import { type SocialNetwork, telHref } from '@/lib/site'

type LinkItem = { label: string; href: string }

export async function Footer({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'Footer' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const [footer, services, settings] = await Promise.all([
    getFooter(locale).catch(() => null),
    getServices(locale).catch(() => []),
    getSettings(locale),
  ])
  const other = locale === 'ar' ? 'en' : 'ar'

  const defaultColumns: { title: string; links: LinkItem[] }[] = [
    {
      title: t('company'),
      links: [
        { label: t('about'), href: routes.about },
        { label: tc('nav.caseStudies'), href: routes.caseStudies },
        { label: tc('nav.plans'), href: routes.plans },
        { label: tc('nav.products'), href: routes.products },
        { label: t('careers'), href: routes.careers },
        { label: t('contactUs'), href: routes.contact },
      ],
    },
    {
      title: t('resources'),
      links: [
        { label: tc('nav.insights'), href: routes.insights },
        { label: t('guides'), href: routes.resources },
        { label: t('healthCheck'), href: routes.healthCheck },
      ],
    },
  ]
  const visible = (l: LinkItem) =>
    (settings.showCareers || !isCareersHref(l.href)) && (settings.youtube.enabled || !isVideosHref(l.href))
  const columns = (
    footer?.columns?.length
      ? footer.columns.map((c) => ({ title: c.title, links: c.links ?? [] }))
      : defaultColumns
  ).map((c) => ({ ...c, links: c.links.filter(visible) }))
  const legal: LinkItem[] = footer?.legalLinks?.length
    ? footer.legalLinks.filter(visible)
    : [
        { label: t('privacy'), href: routes.privacy },
        { label: t('terms'), href: routes.terms },
      ]
  const hq = settings.offices.find((o) => o.hq) ?? settings.offices[0]
  const others = settings.offices.filter((o) => o !== hq)
  const [firstPhone, ...otherPhones] = settings.phones

  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-forest-950 text-white/70">
      <Container className="grid gap-12 py-16 lg:grid-cols-12 lg:py-20">
        <div className="lg:col-span-4">
          <Logo className="text-3xl" />
          <p className="mt-5 max-w-sm text-sm leading-relaxed">{footer?.tagline || t('tagline')}</p>
          <ul className="mt-6 flex gap-2" aria-label={t('social')}>
            {(Object.keys(settings.socials) as SocialNetwork[]).map((n) => {
              const Icon = socialIcons[n]
              return (
                <li key={n}>
                  <a
                    href={settings.socials[n]}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={socialLabels[n]}
                    className="grid size-10 place-items-center rounded-full border border-white/10 text-white/70 transition hover:border-green-400 hover:text-green-400"
                  >
                    <Icon className="size-4" />
                  </a>
                </li>
              )
            })}
          </ul>
        </div>

        {services.length ? (
          <FooterCol title={t('services')} className="lg:col-span-3">
            {services.map((s) => (
              <FooterLink key={s.id} href={routes.service(s.slug)} external={tc('externalLink')}>
                {s.title}
              </FooterLink>
            ))}
          </FooterCol>
        ) : null}

        <div className="grid grid-cols-2 gap-8 lg:col-span-2 lg:grid-cols-1">
          {columns.map((col, i) => (
            <FooterCol key={col.title} title={col.title}>
              {col.links.map((l) => (
                <FooterLink key={l.href + l.label} href={l.href} external={tc('externalLink')}>
                  {l.label}
                </FooterLink>
              ))}
              {/* The client portal always closes the last column. */}
              {i === columns.length - 1 ? (
                <FooterLink href={settings.clientPortalUrl} external={tc('externalLink')}>
                  {tc('nav.clientPortal')}
                </FooterLink>
              ) : null}
            </FooterCol>
          ))}
        </div>

        <FooterCol title={t('contact')} className="lg:col-span-3">
          {firstPhone ? (
            <li>
              <a
                href={settings.wa(tc('whatsapp.defaultMessage'))}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 py-1 text-sm hover:text-green-400"
              >
                <WhatsAppIcon className="size-4 shrink-0 text-whatsapp" />
                <span dir="ltr">{firstPhone}</span>
                <span className="sr-only">(WhatsApp, {tc('externalLink')})</span>
              </a>
            </li>
          ) : null}
          {otherPhones.map((p) => (
            <li key={p}>
              <a
                href={telHref(p)}
                className="inline-flex items-center gap-2.5 py-1 text-sm hover:text-green-400"
              >
                <Phone aria-hidden className="size-4 shrink-0 text-green-400" />
                <span dir="ltr">{p}</span>
              </a>
            </li>
          ))}
          <li>
            <a
              href={`mailto:${settings.email}`}
              className="inline-flex items-center gap-2.5 py-1 text-sm hover:text-green-400"
            >
              <Mail aria-hidden className="size-4 shrink-0 text-green-400" />
              {settings.email}
            </a>
          </li>
          <li className="flex gap-2.5 py-1 text-sm">
            <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-green-400" />
            <span>
              {hq?.address || t('address')}
              {others.length ? (
                <span className="mt-1 block text-white/50">
                  {others.map((o) => o.city).join(' · ')}: {others[0]?.role}
                </span>
              ) : null}
            </span>
          </li>
        </FooterCol>
      </Container>

      <div className="border-t border-white/10">
        <Container className="flex flex-col items-center justify-between gap-4 py-6 pb-40 text-xs text-white/60 sm:flex-row sm:pb-6">
          <p>{t('rights', { year: new Date().getFullYear() })}</p>
          {/* Clear of the floating WhatsApp and chat buttons: space below on phones, beside on desktop. */}
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 sm:me-16 2xl:me-0">
            {legal.map((l) => (
              <SmartLink key={l.href} href={l.href} className="hover:text-white">
                {l.label}
              </SmartLink>
            ))}
            <CookieSettingsButton label={t('cookies')} className="cursor-pointer hover:text-white" />
            <Link
              href="/"
              locale={other}
              hrefLang={other}
              lang={other}
              className="hover:text-white"
            >
              {tc('switchLanguage')}
            </Link>
          </div>
        </Container>
      </div>
    </footer>
  )
}

function FooterCol({
  title,
  children,
  className,
}: {
  title: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      <h2 className="mb-4 text-sm font-semibold tracking-wide text-white">{title}</h2>
      <ul className="space-y-1.5">{children}</ul>
    </div>
  )
}

function FooterLink({
  href,
  children,
  external,
}: {
  href: string
  children: ReactNode
  external: string
}) {
  return (
    <li>
      <SmartLink
        href={href}
        externalLabel={external}
        className="inline-block py-1 text-sm transition hover:text-green-400"
      >
        {children}
      </SmartLink>
    </li>
  )
}
