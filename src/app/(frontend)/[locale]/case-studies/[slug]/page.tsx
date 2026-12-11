import { Quote } from 'lucide-react'
import type { Metadata } from 'next'
import Image from 'next/image'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { PageHero } from '@/components/blocks/page-hero'
import { JsonLd } from '@/components/seo/json-ld'
import { WhatsAppButton } from '@/components/blocks/whatsapp-button'
import { CaseStudies } from '@/components/home/case-studies'
import { FinalCta } from '@/components/home/final-cta'
import { RichText } from '@/components/rich-text'
import { Section } from '@/components/ui/section'
import { RelatedVideos } from '@/components/video/related-videos'
import { Link } from '@/i18n/navigation'
import { getCaseStudies, getCaseStudy, mediaUrl, rel, rels } from '@/lib/cms'
import { pageMetadata } from '@/lib/metadata'
import { notFoundOrRedirect } from '@/lib/not-found'
import { routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'
import { absoluteUrl } from '@/lib/site'
import { articleSchema } from '@/lib/structured-data'
import type { Industry, Service, Testimonial } from '@/payload-types'

type Props = { params: Promise<{ locale: string; slug: string }> }

export function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params
  const study = await getCaseStudy(slug, locale)
  if (!study) return {}
  return pageMetadata({
    locale,
    path: routes.caseStudy(slug),
    title: study.title,
    description: study.summary || `${study.metric} ${study.metricLabel}`,
    meta: study.meta,
    image: study.coverImage,
    type: 'article',
    noindex: Boolean(study.isPlaceholder),
  })
}

export default async function CaseStudyPage({ params }: Props) {
  const { locale, slug } = await params
  setRequestLocale(locale)
  const study = await getCaseStudy(slug, locale)
  if (!study) return notFoundOrRedirect(`/${locale}${routes.caseStudy(slug)}`)

  const t = await getTranslations({ locale, namespace: 'CaseStudiesPage' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const [settings, all] = await Promise.all([getSettings(locale), getCaseStudies(locale)])
  const industry = rel<Industry>(study.industry)
  const services = rels<Service>(study.services)
  const testimonial = rel<Testimonial>(study.testimonial)
  const cover = mediaUrl(study.coverImage, 'hero')
  const logo = mediaUrl(study.clientLogo)
  const message = tc('whatsapp.interestMessage', {
    item: study.title,
    url: absoluteUrl(`/${locale}${routes.caseStudy(slug)}`),
  })
  const metrics = [{ value: study.metric, label: study.metricLabel }, ...(study.metrics ?? [])]
  const more = all.filter((c) => c.id !== study.id).slice(0, 6)
  const sections = [
    { key: 'challenge', title: t('challenge'), data: study.challenge },
    { key: 'solution', title: t('solution'), data: study.solution },
    { key: 'results', title: t('results'), data: study.results },
  ].filter((s) => s.data?.root?.children?.length)

  return (
    <>
      <JsonLd
        data={articleSchema({
          locale,
          path: routes.caseStudy(slug),
          headline: study.title,
          description: study.summary || `${study.metric} ${study.metricLabel}`,
          image: cover,
          datePublished: study.createdAt,
          dateModified: study.updatedAt,
        })}
      />
      <PageHero
        crumbs={[
          { label: tc('home'), href: '/' },
          { label: t('title'), href: routes.caseStudies },
          { label: study.client },
        ]}
        crumbsLabel={tc('breadcrumbs')}
        eyebrow={industry ? `${study.client} · ${industry.title}` : study.client}
        lead={study.title}
        lede={study.summary}
        actions={<WhatsAppButton href={settings.wa(message)} label={t('similar')} />}
        aside={
          logo ? (
            <div className="hidden h-40 place-items-center rounded-3xl bg-white p-8 lg:grid">
              <Image
                src={logo}
                alt={study.client}
                width={240}
                height={100}
                unoptimized
                className="max-h-20 w-auto object-contain"
              />
            </div>
          ) : null
        }
      />

      <Section tone="dark" className="py-14 sm:py-16" aria-label={t('metricsLabel')}>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-white/10 bg-white/10 md:grid-cols-4">
          {metrics.slice(0, 4).map((m, i) => (
            <div key={i} className="flex flex-col-reverse gap-2 bg-forest-950 px-5 py-8 text-center">
              <dt className="text-sm text-white/65">{m.label}</dt>
              <dd className="text-3xl font-extrabold tracking-tight text-green-400 sm:text-4xl">
                <bdi>{m.value}</bdi>
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      {cover ? (
        <div className="bg-white pt-16 sm:pt-20">
          <div className="relative mx-auto aspect-[21/9] max-w-6xl overflow-hidden rounded-3xl px-4">
            <Image src={cover} alt="" fill sizes="(min-width: 1152px) 1152px, 100vw" className="object-cover" />
          </div>
        </div>
      ) : null}

      <Section tone="light">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="space-y-14 lg:col-span-8">
            {sections.map((s) => (
              <section key={s.key} aria-labelledby={`cs-${s.key}`}>
                <h2
                  id={`cs-${s.key}`}
                  className="mb-5 text-3xl font-extrabold tracking-tight text-forest-900 uppercase rtl:font-bold rtl:tracking-normal"
                >
                  {s.title}
                </h2>
                <RichText data={s.data} locale={locale} />
              </section>
            ))}
            {testimonial ? (
              <figure className="rounded-3xl border border-slate-200 bg-mint-50 p-8 sm:p-10">
                <Quote aria-hidden className="size-9 fill-green-500/15 text-green-600 rtl:-scale-x-100" />
                <blockquote className="mt-5 text-xl leading-relaxed text-forest-900 ltr:font-serif ltr:text-2xl ltr:italic">
                  <p>{testimonial.quote}</p>
                </blockquote>
                <figcaption className="mt-6 text-sm text-slate-600">
                  <span className="font-semibold text-forest-900">{testimonial.name}</span>
                  {testimonial.company ? ` · ${testimonial.company}` : ''}
                </figcaption>
              </figure>
            ) : null}
          </div>
          <aside className="lg:col-span-4">
            <div className="space-y-6 rounded-3xl border border-slate-200 p-7 lg:sticky lg:top-28">
              <div>
                <h2 className="text-xs font-semibold tracking-[0.14em] text-slate-500 uppercase rtl:tracking-normal">
                  {t('client')}
                </h2>
                <p className="mt-1 font-semibold text-forest-900">{study.client}</p>
              </div>
              {industry ? (
                <div>
                  <h2 className="text-xs font-semibold tracking-[0.14em] text-slate-500 uppercase rtl:tracking-normal">
                    {t('industry')}
                  </h2>
                  <Link
                    href={routes.industry(industry.slug)}
                    className="mt-2 inline-flex rounded-full border border-green-600/30 bg-mint-50 px-3 py-1 text-sm font-semibold text-green-700 transition hover:border-green-600/60"
                  >
                    {industry.title}
                  </Link>
                </div>
              ) : null}
              {services.length ? (
                <div>
                  <h2 className="text-xs font-semibold tracking-[0.14em] text-slate-500 uppercase rtl:tracking-normal">
                    {t('servicesUsed')}
                  </h2>
                  <ul className="mt-2 space-y-1.5">
                    {services.map((s) => (
                      <li key={s.id}>
                        <Link
                          href={routes.service(s.slug)}
                          className="font-semibold text-green-700 hover:underline"
                        >
                          {s.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <WhatsAppButton href={settings.wa(message)} label={t('similar')} size="md" className="w-full" />
            </div>
          </aside>
        </div>
      </Section>

      {more.length ? (
        <CaseStudies
          locale={locale}
          id="more-case-studies"
          studies={more}
          block={{ eyebrow: t('moreEyebrow'), lead: t('moreLead'), accent: t('moreAccent') }}
        />
      ) : null}
      <RelatedVideos locale={locale} field="caseStudies" id={study.id} />
      <FinalCta locale={locale} whatsappMessage={message} />
    </>
  )
}
