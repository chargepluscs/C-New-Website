import { ArrowLeft } from 'lucide-react'
import { getTranslations } from 'next-intl/server'

import { PageHero } from '@/components/blocks/page-hero'
import { ButtonLink } from '@/components/ui/button'

export default async function NotFound() {
  const t = await getTranslations('NotFound')
  return (
    <PageHero
      eyebrow="404"
      lead={t('lead')}
      accent={t('accent')}
      lede={t('lede')}
      actions={
        <ButtonLink href="/" size="lg">
          <ArrowLeft aria-hidden className="rtl:-scale-x-100" />
          {t('home')}
        </ButtonLink>
      }
    />
  )
}
