import type { Metadata } from 'next'
import Image from 'next/image'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { PageHero } from '@/components/blocks/page-hero'
import { WhatsAppButton } from '@/components/blocks/whatsapp-button'
import { CaseStudies } from '@/components/home/case-studies'
import { FinalCta } from '@/components/home/final-cta'
import { iconFor } from '@/components/icons/icon-map'
import { DynamicIcon } from '@/components/icons/dynamic-icon'
import { RichText } from '@/components/rich-text'
import { IconBadge } from '@/components/ui/card'
import { SectionHeader } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import { RelatedVideos } from '@/components/video/related-videos'
import { Link } from '@/i18n/navigation'
import { getCaseStudies, getIndustries, getIndustry, mediaUrl, rel, rels } from '@/lib/cms'
import { pageMetadata } from '@/lib/metadata'
import { notFoundOrRedirect } from '@/lib/not-found'
import { routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'
import { absoluteUrl } from '@/lib/site'
import type { Industry, Service } from '@/payload-types'

type Props = { params: Promise<{ locale: string; slug: string }> }

export function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params
  const industry = await getIndustry(slug, locale)
  if (!industry) return {}
  return pageMetadata({
    locale,
    path: routes.industry(slug),
    title: industry.title,
    description: industry.summary,
    meta: industry.meta,
    image: industry.image,
    noindex: Boolean(industry.isPlaceholder),
  })
}

export default async function IndustryPage({ params }: Props) {
  const { locale, slug } = await params
  setRequestLocale(locale)
  const industry = await getIndustry(slug, locale)
  if (!industry) return notFoundOrRedirect(`/${locale}${routes.industry(slug)}`)

  const t = await getTranslations({ locale, namespace: 'IndustriesPage' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const [settings, studies, all] = await Promise.all([
    getSettings(locale),
    getCaseStudies(locale),
    getIndustries(locale),
  ])
  const related = studies.filter((c) => rel<Industry>(c.industry)?.id === industry.id)
  const services = rels<Service>(industry.services)
  const message = tc('whatsapp.interestMessage', {
    item: industry.title,
    url: absoluteUrl(`/${locale}${routes.industry(slug)}`),
  })
  const image = mediaUrl(industry.image, 'card')

  return (
    <>
      <PageHero
        crumbs={[
          { label: tc('home'), href: '/' },
          { label: t('title'), href: routes.industries },
          { label: industry.title },
        ]}
        crumbsLabel={tc('breadcrumbs')}
        eyebrow={t('eyebrow')}
        lead={industry.title}
        lede={industry.summary}
        actions={<WhatsAppButton href={settings.wa(message)} label={tc('cta.whatsapp')} />}
        aside={
          image ? (
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-white/10">
              <Image
                src={image}
                alt=""
                fill
                sizes="(min-width: 1024px) 40vw, 100vw"
                className="object-cover"
                priority
              />
            </div>
          ) : (
            <div
              aria-hidden
              className="hidden aspect-[4/3] place-items-center rounded-3xl border border-white/10 bg-white/[0.03] lg:grid"
            >
              <DynamicIcon
                name={industry.icon}
                strokeWidth={1}
                className="size-40 text-green-400/80"
              />
            </div>
          )
        }
      />

      {industry.body ? (
        <Section tone="light">
          <div className="mx-auto max-w-3xl">
            <RichText data={industry.body} locale={locale} />
          </div>
        </Section>
      ) : null}

      {industry.challenges?.length ? (
        <Section tone="mint" id="challenges">
          <SectionHeader
            eyebrow={t('challengesEyebrow')}
            lead={t('challengesLead')}
            accent={t('challengesAccent')}
          />
          <ul className="grid gap-4 md:grid-cols-2">
            {industry.challenges.map((c, i) => (
              <li
                key={c.id ?? i}
                className="rounded-2xl border border-mint-200 bg-white p-6 shadow-soft sm:p-7"
              >
                <h3 className="text-lg font-bold text-forest-900">{c.title}</h3>
                {c.body ? (
                  <p className="mt-2 text-[0.95rem] leading-relaxed text-slate-600">{c.body}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {services.length ? (
        <Section tone="light" id="services">
          <SectionHeader
            eyebrow={t('servicesEyebrow')}
            lead={t('servicesLead')}
            accent={t('servicesAccent')}
          />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((s) => {
              const SIcon = iconFor(s.icon)
              return (
                <li key={s.id}>
                  <Link
                    href={routes.service(s.slug)}
                    className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-soft transition hover:-translate-y-1 hover:border-green-500/40 hover:shadow-lg"
                  >
                    <IconBadge>
                      <SIcon aria-hidden />
                    </IconBadge>
                    <span className="mt-5 text-lg font-bold text-forest-900">{s.title}</span>
                    <span className="mt-2 text-sm leading-relaxed text-slate-600">{s.summary}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </Section>
      ) : null}

      {related.length ? (
        <CaseStudies
          locale={locale}
          studies={related}
          block={{
            eyebrow: t('relatedEyebrow'),
            lead: t('relatedLead'),
            accent: t('relatedAccent'),
          }}
        />
      ) : null}

      {all.length > 1 ? (
        <Section tone="mint" aria-labelledby="other-industries">
          <h2
            id="other-industries"
            className="mb-6 text-sm font-semibold tracking-[0.14em] text-slate-500 uppercase rtl:tracking-normal"
          >
            {t('others')}
          </h2>
          <ul className="flex flex-wrap gap-3">
            {all
              .filter((i) => i.id !== industry.id)
              .map((i) => (
                <li key={i.id}>
                  <Link
                    href={routes.industry(i.slug)}
                    className="inline-flex rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-forest-900 transition hover:border-green-600 hover:text-green-700"
                  >
                    {i.title}
                  </Link>
                </li>
              ))}
          </ul>
        </Section>
      ) : null}

      <RelatedVideos locale={locale} field="industries" id={industry.id} />
      <FinalCta locale={locale} whatsappMessage={message} />
    </>
  )
}
