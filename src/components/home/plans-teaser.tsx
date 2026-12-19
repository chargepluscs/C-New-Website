import { getTranslations } from 'next-intl/server'

import { headerCopy } from '@/components/blocks/header-copy'
import { PlanCard, type PlanCardLabels } from '@/components/cards/plan-card'
import { ButtonLink } from '@/components/ui/button'
import { SectionHeader } from '@/components/ui/heading'
import { Reveal } from '@/components/ui/reveal'
import { Section } from '@/components/ui/section'
import { getPlans } from '@/lib/cms'
import { routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'
import { cn } from '@/lib/utils'
import type { Plan, PlansBlock } from '@/payload-types'

type T = (key: string, values?: Record<string, string | number>) => string

/** Card labels for one plan, with its numbers filled in. */
export function planCardLabels(t: T, p: Plan, locale: string): PlanCardLabels {
  const num = (n: number) => new Intl.NumberFormat(`${locale}-u-nu-latn`).format(n)
  const perUser =
    p.priceFromEgp && p.userLimit
      ? t('perUser', {
          currency: t('currency'),
          amount: num(Math.round(p.priceFromEgp / p.userLimit)),
          users: num(p.userLimit),
        })
      : ''
  return {
    popular: t('popular'),
    from: t('from'),
    price: t('price'),
    perMonth: t('perMonth'),
    currency: t('currency'),
    cta: t('cta'),
    visits: t('visits'),
    visitsDetail: t('visitsDetail'),
    users: t('users'),
    usersValue: t('usersValue', { n: num(p.userLimit ?? 0) }),
    usersDetail: t('usersDetail'),
    response: t('response'),
    responseValue: t('responseValue', { n: num(p.criticalResponseMinutes ?? 0) }),
    responseDetail: t('responseDetail'),
    perUser,
  }
}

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
              labels={planCardLabels(t, p, locale)}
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
