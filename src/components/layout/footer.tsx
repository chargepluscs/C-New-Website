import { ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'

import { Logo } from '@/components/brand/logo'
import { socialIcons, socialLabels, WhatsAppIcon } from '@/components/icons/social'
import { Container } from '@/components/ui/container'
import { services } from '@/content/home'
import { Link } from '@/i18n/navigation'
import { routes } from '@/lib/routes'
import { site, type SocialNetwork, telHref, whatsappHref } from '@/lib/site'

export async function Footer({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'Footer' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const ts = await getTranslations({ locale, namespace: 'Services.items' })
  const other = locale === 'ar' ? 'en' : 'ar'

  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-forest-950 text-white/70">
      <Container className="grid gap-12 py-16 lg:grid-cols-12 lg:py-20">
        <div className="lg:col-span-4">
          <Logo className="text-3xl" />
          <p className="mt-5 max-w-sm text-sm leading-relaxed">{t('tagline')}</p>
          <ul className="mt-6 flex gap-2" aria-label={t('social')}>
            {(Object.keys(site.socials) as SocialNetwork[]).map((n) => {
              const Icon = socialIcons[n]
              return (
                <li key={n}>
                  <a
                    href={site.socials[n]}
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

        <FooterCol title={t('services')} className="lg:col-span-3">
          {services.map((s) => (
            <FooterLink key={s.id} href={routes.service(s.id)}>
              {ts(`${s.id}.title`)}
            </FooterLink>
          ))}
        </FooterCol>

        <div className="grid grid-cols-2 gap-8 lg:col-span-2 lg:grid-cols-1">
          <FooterCol title={t('company')}>
            <FooterLink href={routes.about}>{t('about')}</FooterLink>
            <FooterLink href={routes.caseStudies}>{tc('nav.caseStudies')}</FooterLink>
            <FooterLink href={routes.plans}>{tc('nav.plans')}</FooterLink>
            <FooterLink href={routes.careers}>{t('careers')}</FooterLink>
            <FooterLink href={routes.contact}>{t('contactUs')}</FooterLink>
          </FooterCol>
          <FooterCol title={t('resources')}>
            <FooterLink href={routes.insights}>{tc('nav.insights')}</FooterLink>
            <FooterLink href={routes.resources}>{t('guides')}</FooterLink>
            <FooterLink href={routes.healthCheck}>{t('healthCheck')}</FooterLink>
            <li>
              <a
                href={site.clientPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 py-1 text-sm hover:text-green-400"
              >
                {tc('nav.clientPortal')}
                <ArrowUpRight aria-hidden className="size-3.5 rtl:-scale-x-100" />
                <span className="sr-only">({tc('externalLink')})</span>
              </a>
            </li>
          </FooterCol>
        </div>

        <FooterCol title={t('contact')} className="lg:col-span-3">
          <li>
            <a
              href={whatsappHref(tc('whatsapp.defaultMessage'))}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 py-1 text-sm hover:text-green-400"
            >
              <WhatsAppIcon className="size-4 shrink-0 text-whatsapp" />
              <span dir="ltr">{site.phones[0]}</span>
            </a>
          </li>
          {site.phones.slice(1).map((p) => (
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
              href={`mailto:${site.email}`}
              className="inline-flex items-center gap-2.5 py-1 text-sm hover:text-green-400"
            >
              <Mail aria-hidden className="size-4 shrink-0 text-green-400" />
              {site.email}
            </a>
          </li>
          <li className="flex gap-2.5 py-1 text-sm">
            <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-green-400" />
            <span>
              {t('address')}
              <span className="mt-1 block text-white/50">{t('gulf')}</span>
            </span>
          </li>
        </FooterCol>
      </Container>

      <div className="border-t border-white/10">
        <Container className="flex flex-col items-center justify-between gap-4 py-6 pb-24 text-xs text-white/60 sm:flex-row sm:pb-6">
          <p>{t('rights', { year: new Date().getFullYear() })}</p>
          <div className="flex items-center gap-5">
            <Link href={routes.privacy} className="hover:text-white">
              {t('privacy')}
            </Link>
            <Link href={routes.terms} className="hover:text-white">
              {t('terms')}
            </Link>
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

function FooterLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <li>
      <Link href={href} className="inline-block py-1 text-sm transition hover:text-green-400">
        {children}
      </Link>
    </li>
  )
}
