import { Check } from 'lucide-react'
import { getTranslations } from 'next-intl/server'

import { WhatsAppIcon } from '@/components/icons/social'
import { ButtonAnchor, ButtonLink } from '@/components/ui/button'
import { PlusGrid } from '@/components/ui/glow'
import { SectionHeader } from '@/components/ui/heading'
import { Reveal } from '@/components/ui/reveal'
import { Section } from '@/components/ui/section'
import { plans } from '@/content/home'
import { isLive, routes } from '@/lib/routes'
import { whatsappHref } from '@/lib/site'
import { cn } from '@/lib/utils'

export async function PlansTeaser({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'Plans' })
  const tw = await getTranslations({ locale, namespace: 'Common.whatsapp' })

  return (
    <Section id="plans" tone="mint">
      <SectionHeader
        align="center"
        eyebrow={t('eyebrow')}
        lead={t('lead')}
        accent={t('accent')}
        lede={t('lede')}
      />
      <ul className="mx-auto grid max-w-6xl items-stretch gap-5 lg:grid-cols-3">
        {plans.map((p, i) => {
          const name = t(`items.${p.id}.name`)
          const features = t.raw(`items.${p.id}.features`) as string[]
          const dark = p.popular
          return (
            <Reveal as="li" key={p.id} delay={i * 90} className={cn(dark && 'lg:-my-4')}>
              <article
                className={cn(
                  'relative isolate flex h-full flex-col overflow-hidden rounded-3xl p-7 sm:p-8',
                  dark
                    ? 'bg-forest-950 text-white shadow-glow'
                    : 'border border-mint-200 bg-white shadow-soft',
                )}
              >
                {dark ? (
                  <PlusGrid className="opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_60%)]" />
                ) : null}
                <div className="flex items-center justify-between gap-3">
                  <h3
                    dir="ltr"
                    className={cn(
                      'text-2xl font-extrabold tracking-tight',
                      dark ? 'text-white' : 'text-forest-900',
                    )}
                  >
                    {name}
                  </h3>
                  {p.popular ? (
                    <span className="rounded-full bg-green-400 px-3 py-1 text-xs font-bold text-forest-950">
                      {t('popular')}
                    </span>
                  ) : null}
                </div>
                <p className={cn('mt-2 text-sm', dark ? 'text-white/70' : 'text-slate-600')}>
                  {t(`items.${p.id}.for`)}
                </p>
                <div
                  className={cn(
                    'mt-7 border-y py-5',
                    dark ? 'border-white/10' : 'border-slate-100',
                  )}
                >
                  {p.priceFromEgp ? (
                    <p
                      className={cn(
                        'text-xs tracking-wide uppercase rtl:tracking-normal',
                        dark ? 'text-white/60' : 'text-slate-500',
                      )}
                    >
                      {t('from')}
                    </p>
                  ) : null}
                  {/* PLACEHOLDER: price — "Request a quote" until Charge+ approves published prices. */}
                  <p
                    className={cn(
                      'mt-1 text-2xl font-bold',
                      dark ? 'text-green-400' : 'text-forest-900',
                    )}
                  >
                    {t('price')}
                  </p>
                </div>
                <ul className="mt-6 flex-1 space-y-3">
                  {features.map((f) => (
                    <li
                      key={f}
                      className={cn(
                        'flex items-start gap-3 text-sm',
                        dark ? 'text-white/85' : 'text-slate-700',
                      )}
                    >
                      <Check
                        aria-hidden
                        className={cn(
                          'mt-0.5 size-4 shrink-0',
                          dark ? 'text-green-400' : 'text-green-600',
                        )}
                      />
                      {f}
                    </li>
                  ))}
                </ul>
                <ButtonAnchor
                  href={whatsappHref(tw('planMessage', { plan: name }))}
                  variant={dark ? 'primary' : 'solid'}
                  className="mt-8 w-full"
                >
                  <WhatsAppIcon />
                  {t('cta')}
                  <span className="sr-only">: {name}</span>
                </ButtonAnchor>
              </article>
            </Reveal>
          )
        })}
      </ul>
      {isLive(routes.plans) ? (
        <div className="mt-12 text-center">
          <ButtonLink href={routes.plans} variant="outline-dark">
            {t('compare')}
          </ButtonLink>
        </div>
      ) : null}
    </Section>
  )
}
