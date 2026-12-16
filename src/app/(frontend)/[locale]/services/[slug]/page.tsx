import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { CheckList } from '@/components/blocks/check-list'
import { FaqSection } from '@/components/blocks/faq'
import { PageHero } from '@/components/blocks/page-hero'
import { JsonLd } from '@/components/seo/json-ld'
import { WhatsAppButton } from '@/components/blocks/whatsapp-button'
import { getKitLabels } from '@/components/forms/labels'
import {
  ServiceRequestButton,
  ServiceRequestDialog,
  type ServiceRequestLabels,
} from '@/components/forms/service-request'
import { CaseStudies } from '@/components/home/case-studies'
import { FinalCta } from '@/components/home/final-cta'
import { DynamicIcon } from '@/components/icons/dynamic-icon'
import { RichText } from '@/components/rich-text'
import { IconBadge } from '@/components/ui/card'
import { SectionHeader } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import { RelatedVideos } from '@/components/video/related-videos'
import { Link } from '@/i18n/navigation'
import { getCaseStudies, getFaqs, getService, getServices, rels } from '@/lib/cms'
import { pageMetadata } from '@/lib/metadata'
import { notFoundOrRedirect } from '@/lib/not-found'
import { routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'
import { absoluteUrl } from '@/lib/site'
import { serviceSchema } from '@/lib/structured-data'
import type { Service } from '@/payload-types'

type Props = { params: Promise<{ locale: string; slug: string }> }

export function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params
  const service = await getService(slug, locale)
  if (!service) return {}
  return pageMetadata({
    locale,
    path: routes.service(slug),
    title: service.title,
    description: service.summary,
    meta: service.meta,
    noindex: Boolean(service.isPlaceholder),
  })
}

export default async function ServicePage({ params }: Props) {
  const { locale, slug } = await params
  setRequestLocale(locale)
  const service = await getService(slug, locale)
  if (!service) return notFoundOrRedirect(`/${locale}${routes.service(slug)}`)

  const t = await getTranslations({ locale, namespace: 'ServicesPage' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const tr = await getTranslations({ locale, namespace: 'ServiceRequest' })
  const [settings, all, studies, faqs, { labels: kit, phone }] = await Promise.all([
    getSettings(locale),
    getServices(locale),
    getCaseStudies(locale),
    getFaqs(locale, undefined, service.id),
    getKitLabels(locale),
  ])
  const requestLabels: ServiceRequestLabels = {
    button: tr('button'),
    title: tr('title'),
    intro: tr('intro'),
    serviceLabel: tr('serviceLabel'),
    close: tr('close'),
    send: tr('send'),
    fields: {
      company: tr('fields.company'),
      name: tr('fields.name'),
      email: tr('fields.email'),
      phone: tr('fields.phone'),
      note: tr('fields.note'),
    },
    phone,
  }
  const related = studies.filter((c) => rels<Service>(c.services).some((s) => s.id === service.id))
  const others = all.filter((s) => s.id !== service.id)
  const message = tc('whatsapp.interestMessage', {
    item: service.title,
    url: absoluteUrl(`/${locale}${routes.service(slug)}`),
  })
  const points = service.points?.map((p) => p.text) ?? []

  return (
    <>
      <JsonLd
        data={serviceSchema({
          locale,
          path: routes.service(slug),
          name: service.title,
          description: service.summary,
        })}
      />
      <PageHero
        crumbs={[
          { label: tc('home'), href: '/' },
          { label: t('title'), href: routes.services },
          { label: service.title },
        ]}
        crumbsLabel={tc('breadcrumbs')}
        eyebrow={t('eyebrow')}
        lead={service.title}
        lede={service.summary}
        actions={
          <>
            <ServiceRequestButton label={requestLabels.button} />
            <WhatsAppButton href={settings.wa(message)} label={tc('cta.whatsapp')} />
          </>
        }
        aside={
          points.length ? (
            <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-7 backdrop-blur-md sm:p-8">
              <IconBadge tone="dark" className="size-14 [&_svg]:size-7">
                <DynamicIcon name={service.icon} aria-hidden />
              </IconBadge>
              <h2 className="mt-6 text-sm font-semibold tracking-[0.14em] text-white/60 uppercase rtl:tracking-normal">
                {t('atAGlance')}
              </h2>
              <CheckList items={points} tone="dark" className="mt-4" />
            </div>
          ) : null
        }
      />

      {service.body ? (
        <Section tone="light">
          <div className="mx-auto max-w-3xl">
            <RichText data={service.body} locale={locale} />
          </div>
        </Section>
      ) : null}

      {service.included?.length ? (
        <Section tone="mint" id="included">
          <SectionHeader eyebrow={t('includedEyebrow')} lead={t('includedLead')} accent={t('includedAccent')} />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {service.included.map((item, i) => (
              <li
                key={item.id ?? i}
                className="rounded-2xl border border-mint-200 bg-white p-6 shadow-soft sm:p-7"
              >
                <span aria-hidden className="font-serif text-2xl text-green-600 italic">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-3 text-lg font-bold text-forest-900">{item.title}</h3>
                {item.body ? (
                  <p className="mt-2 text-[0.95rem] leading-relaxed text-slate-600">{item.body}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {related.length ? (
        <CaseStudies
          locale={locale}
          studies={related}
          block={{ eyebrow: t('relatedEyebrow'), lead: t('relatedLead'), accent: t('relatedAccent') }}
        />
      ) : null}

      <Section tone="dark" id="request" aria-labelledby="request-heading">
        <div className="flex flex-wrap items-center justify-between gap-8">
          <div className="max-w-2xl">
            <h2 id="request-heading" className="text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
              {tr('bandLead')} <span className="text-green-400">{service.title}</span>?
            </h2>
            <p className="mt-3 text-lg text-white/70">{tr('bandText')}</p>
            <p className="mt-4 text-white/70">
              {tr('notSure')}{' '}
              <Link href={routes.healthCheck} className="font-semibold text-green-400 underline-offset-4 hover:underline">
                {tc('cta.healthCheck')}
              </Link>
              {' · '}
              <Link href={routes.assessment} className="font-semibold text-green-400 underline-offset-4 hover:underline">
                {tc('cta.assessment')}
              </Link>
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ServiceRequestButton label={requestLabels.button} />
            <WhatsAppButton href={settings.wa(message)} label={tc('cta.whatsapp')} />
          </div>
        </div>
      </Section>

      <FaqSection locale={locale} faqs={faqs} tone="mint" />

      {others.length ? (
        <Section tone="light" aria-labelledby="other-services">
          <h2
            id="other-services"
            className="mb-6 text-sm font-semibold tracking-[0.14em] text-slate-500 uppercase rtl:tracking-normal"
          >
            {t('others')}
          </h2>
          <ul className="flex flex-wrap gap-3">
            {others.map((s) => (
              <li key={s.id}>
                <Link
                  href={routes.service(s.slug)}
                  className="inline-flex rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-forest-900 transition hover:border-green-600 hover:text-green-700"
                >
                  {s.title}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <RelatedVideos locale={locale} field="services" id={service.id} />
      <FinalCta locale={locale} whatsappMessage={message} />

      <ServiceRequestDialog
        service={{ slug: service.slug, title: service.title }}
        locale={locale}
        kit={kit}
        labels={requestLabels}
        whatsappHref={settings.wa(message)}
      />
    </>
  )
}
