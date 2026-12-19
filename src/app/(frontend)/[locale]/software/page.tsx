import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { PageHero } from '@/components/blocks/page-hero'
import { WhatsAppButton } from '@/components/blocks/whatsapp-button'
import { FinalCta } from '@/components/home/final-cta'
import { SoftwareCatalogue } from '@/components/software/software-catalogue'
import { Section } from '@/components/ui/section'
import { pageMetadata } from '@/lib/metadata'
import { routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'SoftwarePage' })
  return pageMetadata({ locale, path: routes.software, title: t('title'), description: t('lede') })
}

export default async function SoftwareListPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'SoftwarePage' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const settings = await getSettings(locale)
  const message = t('whatsappMessage')

  return (
    <>
      <PageHero
        crumbs={[{ label: tc('home'), href: '/' }, { label: t('title') }]}
        crumbsLabel={tc('breadcrumbs')}
        eyebrow={t('eyebrow')}
        lead={t('lead')}
        accent={t('accent')}
        lede={t('lede')}
        actions={<WhatsAppButton href={settings.wa(message)} label={t('askWhatsapp')} />}
      />
      <Section tone="light">
        <h2 className="sr-only">{t('listTitle')}</h2>
        <SoftwareCatalogue locale={locale} />
      </Section>
      <FinalCta locale={locale} whatsappMessage={message} />
    </>
  )
}
