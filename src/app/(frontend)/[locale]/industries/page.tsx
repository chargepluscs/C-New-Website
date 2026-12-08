import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { PageHero } from '@/components/blocks/page-hero'
import { WhatsAppButton } from '@/components/blocks/whatsapp-button'
import { CaseStudies } from '@/components/home/case-studies'
import { FinalCta } from '@/components/home/final-cta'
import { Industries } from '@/components/home/industries'
import { pageMetadata } from '@/lib/metadata'
import { routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'IndustriesPage' })
  return pageMetadata({ locale, path: routes.industries, title: t('title'), description: t('lede') })
}

export default async function IndustriesPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'IndustriesPage' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const settings = await getSettings(locale)
  return (
    <>
      <PageHero
        crumbs={[{ label: tc('home'), href: '/' }, { label: t('title') }]}
        crumbsLabel={tc('breadcrumbs')}
        eyebrow={t('eyebrow')}
        lead={t('lead')}
        accent={t('accent')}
        lede={t('lede')}
        actions={
          <WhatsAppButton
            href={settings.wa(tc('whatsapp.defaultMessage'))}
            label={tc('cta.whatsapp')}
          />
        }
      />
      <Industries locale={locale} bare />
      <CaseStudies locale={locale} />
      <FinalCta locale={locale} />
    </>
  )
}
