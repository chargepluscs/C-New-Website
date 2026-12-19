import { CalendarCheck, Headset, Siren } from 'lucide-react'
import { getTranslations } from 'next-intl/server'

import { SectionHeader } from '@/components/ui/heading'
import { Reveal } from '@/components/ui/reveal'
import { Section } from '@/components/ui/section'
import { cn } from '@/lib/utils'
import type { Plan } from '@/payload-types'

/** Engineer visits a month per plan, drawn as one tile per visit so the step-up is visible. */
export async function VisitsSection({ locale, plans }: { locale: string; plans: Plan[] }) {
  const shown = plans.filter((p) => (p.scheduledVisits ?? 0) + (p.onCallVisits ?? 0) > 0)
  if (!shown.length) return null
  const t = await getTranslations({ locale, namespace: 'PlansPage' })
  const num = (n: number) => new Intl.NumberFormat(`${locale}-u-nu-latn`).format(n)

  return (
    <Section tone="deep" id="visits">
      <SectionHeader
        tone="dark"
        eyebrow={t('visitsEyebrow')}
        lead={t('visitsLead')}
        accent={t('visitsAccent')}
        lede={t('visitsLede')}
      />
      <div className="mt-2 mb-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/70" aria-hidden>
        <span className="inline-flex items-center gap-2">
          <span className="grid size-5 place-items-center rounded-md bg-green-400 text-forest-950">
            <CalendarCheck className="size-3" />
          </span>
          {t('scheduled')}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="grid size-5 place-items-center rounded-md border border-green-400 text-green-400">
            <Siren className="size-3" />
          </span>
          {t('onCall')}
        </span>
      </div>
      <ul className="space-y-4">
        {shown.map((p, i) => {
          const scheduled = p.scheduledVisits ?? 0
          const onCall = p.onCallVisits ?? 0
          return (
            <Reveal
              as="li"
              key={p.id}
              delay={i * 90}
              className={cn(
                'grid items-center gap-5 rounded-3xl p-5 sm:p-6 lg:grid-cols-[11rem_1fr_auto]',
                p.popular
                  ? 'bg-white/[0.07] ring-1 ring-green-400/40'
                  : 'bg-white/[0.03] ring-1 ring-white/10',
              )}
            >
              <div>
                {p.tagline ? (
                  <p className="text-xs font-semibold tracking-[0.14em] text-green-400 uppercase rtl:tracking-normal">
                    {p.tagline}
                  </p>
                ) : null}
                <h3 dir="auto" className="text-2xl font-extrabold tracking-tight text-white">
                  {p.name}
                </h3>
              </div>
              <div>
                <p className="sr-only">
                  {num(scheduled)} {t('scheduled')}, {num(onCall)} {t('onCall')}
                </p>
                <div className="flex flex-wrap gap-1.5 sm:gap-2" aria-hidden>
                  {Array.from({ length: scheduled }, (_, k) => (
                    <span
                      key={`s${k}`}
                      className="grid size-8 place-items-center rounded-lg bg-green-400 text-forest-950 shadow-glow sm:size-12 sm:rounded-xl"
                    >
                      <CalendarCheck className="size-4 sm:size-5" />
                    </span>
                  ))}
                  {Array.from({ length: onCall }, (_, k) => (
                    <span
                      key={`o${k}`}
                      className="grid size-8 place-items-center rounded-lg border-2 border-green-400/80 text-green-400 sm:size-12 sm:rounded-xl"
                    >
                      <Siren className="size-4 sm:size-5" />
                    </span>
                  ))}
                </div>
                <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-white/70">
                  <Headset aria-hidden className="size-4 text-green-400" />
                  {t('remotePlus')}
                  {p.criticalResponseMinutes ? (
                    <>
                      <span aria-hidden className="hidden text-white/30 sm:inline">
                        ·
                      </span>
                      <span className="basis-full sm:basis-auto">
                        {t('responseIn', { n: num(p.criticalResponseMinutes) })}
                      </span>
                    </>
                  ) : null}
                </p>
              </div>
              <p className="flex items-baseline gap-2 lg:flex-col lg:items-end lg:gap-0 lg:text-end">
                <span className="text-5xl font-extrabold text-green-400 sm:text-6xl">
                  {num(scheduled + onCall)}
                </span>
                <span className="text-sm text-white/60">{t('visitsTotal')}</span>
              </p>
            </Reveal>
          )
        })}
      </ul>
    </Section>
  )
}
