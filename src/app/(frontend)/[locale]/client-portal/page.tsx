import { Headset } from 'lucide-react'
import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { PageHero } from '@/components/blocks/page-hero'
import { WhatsAppButton } from '@/components/blocks/whatsapp-button'
import { ButtonLink } from '@/components/ui/button'
import { pageMetadata } from '@/lib/metadata'
import { routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'

/**
 * Shown while Site settings → Client portal URL is empty. Once that URL is set, the menu, footer
 * and assistant link straight to the real portal and nothing links here any more.
 */
type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'ClientPortal' })
  return pageMetadata({ locale, path: routes.clientPortal, title: t('title'), description: t('lede'), noindex: true })
}

export default async function ClientPortalPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'ClientPortal' })
  const settings = await getSettings(locale)

  return (
    <PageHero
      eyebrow={t('eyebrow')}
      lead={t('lead')}
      accent={t('accent')}
      lede={t('lede')}
      actions={
        <>
          <WhatsAppButton href={settings.wa(t('whatsappMessage'))} label={t('whatsapp')} />
          <ButtonLink href={routes.contact} variant="outline" size="lg">
            <Headset aria-hidden />
            {t('contact')}
          </ButtonLink>
        </>
      }
    />
  )
}
