import { ArrowRight, Check, Plus } from 'lucide-react'
import { getTranslations } from 'next-intl/server'

import { WhatsAppIcon } from '@/components/icons/social'
import { ButtonAnchor } from '@/components/ui/button'
import { SectionHeader } from '@/components/ui/heading'
import { Reveal } from '@/components/ui/reveal'
import { Section } from '@/components/ui/section'
import { getSettings } from '@/lib/settings'
import { cn } from '@/lib/utils'
import type { Plan } from '@/payload-types'

/**
 * "Which plan fits?": who each plan is for, and what each plan adds over the one below it.
 * The first plan lists its own highlights; the others list only their "why step up" reasons.
 */
export async function StepUpSection({ locale, plans }: { locale: string; plans: Plan[] }) {
  if (plans.length < 2) return null
  const t = await getTranslations({ locale, namespace: 'PlansPage' })
  const tw = await getTranslations({ locale, namespace: 'Common.whatsapp' })
  const settings = await getSettings(locale)

  return (
    <Section tone="light" id="choose">
      <SectionHeader
        align="center"
        eyebrow={t('stepEyebrow')}
        lead={t('stepLead')}
        accent={t('stepAccent')}
        lede={t('stepLede')}
      />
      <ol className="mx-auto grid max-w-6xl gap-5 lg:grid-cols-3">
        {plans.map((p, i) => {
          const prev = plans[i - 1]
          const reasons = prev ? (p.upgradeReasons ?? []) : []
          const list = prev && reasons.length ? reasons : (p.highlights ?? []).slice(1)
          return (
            <Reveal
              as="li"
              key={p.id}
              delay={i * 90}
              className={cn(
                'relative flex flex-col rounded-3xl border p-7',
                p.popular ? 'border-green-500 bg-mint-50 shadow-soft' : 'border-slate-200 bg-white',
              )}
            >
              {i > 0 ? (
                <span
                  aria-hidden
                  className="absolute top-1/2 -start-4 z-10 hidden size-8 -translate-y-1/2 place-items-center rounded-full bg-forest-900 text-white lg:grid"
                >
                  <ArrowRight className="size-4 rtl:rotate-180" />
                </span>
              ) : null}
              {p.tagline ? (
                <p className="text-xs font-semibold tracking-[0.14em] text-green-700 uppercase rtl:tracking-normal">
                  {p.tagline}
                </p>
              ) : null}
              <h3
                dir="auto"
                className="mt-1 text-2xl font-extrabold tracking-tight text-forest-900"
              >
                {p.name}
              </h3>
              {p.description ? (
                <p className="mt-4 text-sm text-slate-600">
                  <span className="font-semibold text-forest-900">{t('bestFor')}: </span>
                  {p.description}
                </p>
              ) : null}
              <p className="mt-6 border-t border-slate-200 pt-5 text-xs font-semibold tracking-[0.14em] text-slate-500 uppercase rtl:tracking-normal">
                {prev && reasons.length ? t('gains', { plan: prev.name }) : t('youGet')}
              </p>
              <ul className="mt-4 flex-1 space-y-3">
                {list.map((r, k) => (
                  <li key={r.id ?? k} className="flex items-start gap-3 text-sm text-slate-700">
                    {prev && reasons.length ? (
                      <Plus
                        aria-hidden
                        className="mt-0.5 size-4 shrink-0 text-green-600"
                        strokeWidth={3}
                      />
                    ) : (
                      <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-green-600" />
                    )}
                    {r.text}
                  </li>
                ))}
              </ul>
              <ButtonAnchor
                href={settings.wa(tw('planMessage', { plan: p.name }))}
                variant={p.popular ? 'primary' : 'outline-dark'}
                className="mt-8 w-full"
              >
                <WhatsAppIcon />
                <bdi>{t('choose', { plan: p.name })}</bdi>
              </ButtonAnchor>
            </Reveal>
          )
        })}
      </ol>
    </Section>
  )
}
