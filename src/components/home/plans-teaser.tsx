import { getTranslations } from 'next-intl/server'

import { headerCopy } from '@/components/blocks/header-copy'
import { PlanCard } from '@/components/cards/plan-card'
import { ButtonLink } from '@/components/ui/button'
import { SectionHeader } from '@/components/ui/heading'
import { Reveal } from '@/components/ui/reveal'
import { Section } from '@/components/ui/section'
import { getPlans } from '@/lib/cms'
import { routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'
import { cn } from '@/lib/utils'
import type { PlansBlock } from '@/payload-types'

export async function PlansTeaser({
  locale,
  block,
}: {
  locale: string
  block?: Partial<PlansBlock>
}) {
  const t = await getTranslations({ locale, namespace: 'Plans' })
  const tw = await getTranslations({ locale, namespace: 'Common.whatsapp' })
  const settings = await getSettings(locale)
  const plans = await getPlans(locale)
  if (!plans.length) return null
  const h = headerCopy(block, t)
  const showCompare = block?.showCompareLink ?? true

  return (
    <Section id="plans" tone="mint">
      <SectionHeader
        align="center"
        eyebrow={h.eyebrow}
        lead={h.lead}
        accent={h.accent}
        lede={h.lede}
      />
      <ul className="mx-auto grid max-w-6xl items-stretch gap-5 lg:grid-cols-3">
        {plans.map((p, i) => (
          <Reveal as="li" key={p.id} delay={i * 90} className={cn(p.popular && 'lg:-my-4')}>
            <PlanCard
              plan={p}
              locale={locale}
              whatsappHref={settings.wa(tw('planMessage', { plan: p.name }))}
              labels={{
                popular: t('popular'),
                from: t('from'),
                price: t('price'),
                perMonth: t('perMonth'),
                currency: t('currency'),
                cta: t('cta'),
              }}
            />
          </Reveal>
        ))}
      </ul>
      {showCompare ? (
        <div className="mt-12 text-center">
          <ButtonLink href={routes.plans} variant="outline-dark">
            {t('compare')}
          </ButtonLink>
        </div>
      ) : null}
    </Section>
  )
}
