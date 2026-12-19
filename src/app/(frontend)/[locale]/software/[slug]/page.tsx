import { ExternalLink } from 'lucide-react'
import type { Metadata } from 'next'
import Image from 'next/image'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { PageHero } from '@/components/blocks/page-hero'
import { WhatsAppButton } from '@/components/blocks/whatsapp-button'
import { FinalCta } from '@/components/home/final-cta'
import { RichText } from '@/components/rich-text'
import { SoftwareCard, softwareLogo } from '@/components/software/software-card'
import { Section } from '@/components/ui/section'
import { VideoCard } from '@/components/video/video-card'
import { Link } from '@/i18n/navigation'
import { getSoftware, getSoftwareItems, rel } from '@/lib/cms'
import { pageMetadata } from '@/lib/metadata'
import { notFoundOrRedirect } from '@/lib/not-found'
import { routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'
import { absoluteUrl } from '@/lib/site'
import type { CaseStudy, Client, SoftwareCategory } from '@/payload-types'

type Props = { params: Promise<{ locale: string; slug: string }> }

export function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params
  const item = await getSoftware(slug, locale)
  if (!item) return {}
  return pageMetadata({
    locale,
    path: routes.softwareItem(slug),
    title: item.title,
    description: item.summary,
    meta: item.meta,
    noindex: Boolean(item.isPlaceholder),
  })
}

export default async function SoftwareItemPage({ params }: Props) {
  const { locale, slug } = await params
  setRequestLocale(locale)
  const item = await getSoftware(slug, locale)
  if (!item) return notFoundOrRedirect(`/${locale}${routes.softwareItem(slug)}`)

  const t = await getTranslations({ locale, namespace: 'SoftwarePage' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const tv = await getTranslations({ locale, namespace: 'Videos' })
  const [settings, all] = await Promise.all([getSettings(locale), getSoftwareItems(locale)])
  const category = rel<SoftwareCategory>(item.category)
  const client = rel<Client>(item.client)
  const study = rel<CaseStudy>(item.caseStudy)
  const logo = softwareLogo(item)
  const categoryId = category?.id ?? item.category
  const others = all
    .filter((s) => s.id !== item.id && (typeof s.category === 'object' ? s.category.id : s.category) === categoryId)
    .slice(0, 3)
  const message = tc('whatsapp.interestMessage', {
    item: item.title,
    url: absoluteUrl(`/${locale}${routes.softwareItem(slug)}`),
  })

  return (
    <>
      <PageHero
        crumbs={[
          { label: tc('home'), href: '/' },
          { label: t('title'), href: routes.software },
          { label: item.title },
        ]}
        crumbsLabel={tc('breadcrumbs')}
        eyebrow={category?.title ?? t('eyebrow')}
        lead={item.title}
        lede={item.summary}
        actions={
          <>
            <WhatsAppButton href={settings.wa(message)} label={t('askDemo')} />
            {item.liveUrl ? (
              <a
                href={item.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-sm font-semibold text-white transition hover:border-green-400 hover:text-green-400"
              >
                {t('visit')}
                <ExternalLink aria-hidden className="size-4" />
              </a>
            ) : null}
          </>
        }
        aside={
          logo ? (
            <div className="relative mx-auto grid aspect-[4/3] max-w-sm place-items-center rounded-3xl bg-white p-10 shadow-lg">
              <Image src={logo} alt={client?.name ?? item.title} fill sizes="24rem" className="object-contain p-10" />
            </div>
          ) : null
        }
      />

      {item.videoId ? (
        <Section tone="light" id="demo" aria-labelledby="demo-heading">
          <div className="mx-auto max-w-4xl">
            <h2
              id="demo-heading"
              className="mb-8 text-3xl font-extrabold tracking-tight text-forest-900 rtl:font-bold rtl:tracking-normal"
            >
              {t('demoTitle')}
            </h2>
            <VideoCard
              video={{ id: item.videoId, title: item.title }}
              locale={locale}
              playLabel={tv('play')}
            />
          </div>
        </Section>
      ) : null}

      {item.features?.length ? (
        <Section tone="mint" id="features">
          <h2 className="mb-8 text-3xl font-extrabold tracking-tight text-forest-900 rtl:font-bold rtl:tracking-normal">
            {t('featuresTitle')}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {item.features.map((f, i) => (
              <li key={f.id ?? i} className="rounded-2xl border border-mint-200 bg-white p-6 shadow-soft sm:p-7">
                <span aria-hidden className="font-serif text-2xl text-green-600 italic">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-3 text-lg font-bold text-forest-900">{f.title}</h3>
                {f.body ? <p className="mt-2 text-[0.95rem] leading-relaxed text-slate-600">{f.body}</p> : null}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {item.body || study || client ? (
        <Section tone="light">
          <div className="mx-auto max-w-3xl">
            {client ? (
              <p className="mb-6 text-sm font-semibold tracking-wide text-green-700 uppercase rtl:tracking-normal">
                {t('builtFor', { client: client.name })}
              </p>
            ) : null}
            {item.body ? <RichText data={item.body} locale={locale} /> : null}
            {study ? (
              <p className="mt-8">
                <Link
                  href={routes.caseStudy(study.slug)}
                  className="font-semibold text-green-700 underline-offset-4 hover:underline"
                >
                  {t('readStory')}
                </Link>
              </p>
            ) : null}
          </div>
        </Section>
      ) : null}

      {others.length ? (
        <Section tone="mint" aria-labelledby="more-software">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2
              id="more-software"
              className="text-3xl font-extrabold tracking-tight text-forest-900 rtl:font-bold rtl:tracking-normal"
            >
              {t('more', { category: category?.title ?? t('title') })}
            </h2>
            <Link href={routes.software} className="font-semibold text-green-700 underline-offset-4 hover:underline">
              {t('all')}
            </Link>
          </div>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((o) => (
              <li key={o.id}>
                <SoftwareCard item={o} labels={{ demo: t('demo'), details: t('details') }} />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <FinalCta locale={locale} whatsappMessage={message} />
    </>
  )
}
