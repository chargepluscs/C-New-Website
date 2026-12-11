import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { PageHero } from '@/components/blocks/page-hero'
import { WhatsAppButton } from '@/components/blocks/whatsapp-button'
import { ProductCatalogue } from '@/components/catalogue/product-catalogue'
import { FinalCta } from '@/components/home/final-cta'
import { Section } from '@/components/ui/section'
import { catalogueProps } from '@/lib/catalogue/catalogue-props'
import { getProductCategories, getProducts } from '@/lib/cms'
import { pageMetadata } from '@/lib/metadata'
import { routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'ProductsPage' })
  return pageMetadata({ locale, path: routes.products, title: t('title'), description: t('lede') })
}

export default async function ProductsPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'ProductsPage' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const [settings, products, categories] = await Promise.all([
    getSettings(locale),
    getProducts(locale),
    getProductCategories(locale),
  ])
  const catalogue = await catalogueProps({ locale, products, categories, wa: settings.wa })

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
            href={settings.wa(tc('whatsapp.productsMessage'))}
            label={t('askWhatsapp')}
          />
        }
      />
      <Section tone="light">
        <h2 className="sr-only">{t('listTitle')}</h2>
        <ProductCatalogue {...catalogue} />
      </Section>
      <FinalCta locale={locale} whatsappMessage={tc('whatsapp.productsMessage')} />
    </>
  )
}
