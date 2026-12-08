import { Check } from 'lucide-react'

import { WhatsAppIcon } from '@/components/icons/social'
import { ButtonAnchor } from '@/components/ui/button'
import { PlusGrid } from '@/components/ui/glow'
import { cn } from '@/lib/utils'
import type { Plan } from '@/payload-types'

export type PlanCardLabels = {
  popular: string
  from: string
  price: string
  perMonth: string
  currency: string
  cta: string
}

/** Plan tier card. The popular plan is the dark one. */
export function PlanCard({
  plan,
  locale,
  labels,
  whatsappHref,
}: {
  plan: Plan
  locale: string
  labels: PlanCardLabels
  whatsappHref: string
}) {
  const dark = Boolean(plan.popular)
  const price = plan.priceFromEgp
    ? new Intl.NumberFormat(`${locale}-u-nu-latn`).format(plan.priceFromEgp)
    : null
  return (
    <article
      className={cn(
        'relative isolate flex h-full flex-col overflow-hidden rounded-3xl p-7 sm:p-8',
        dark ? 'bg-forest-950 text-white shadow-glow' : 'border border-mint-200 bg-white shadow-soft',
      )}
    >
      {dark ? (
        <PlusGrid className="opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_60%)]" />
      ) : null}
      <div className="flex items-center justify-between gap-3">
        <h3
          dir="auto"
          className={cn(
            'text-2xl font-extrabold tracking-tight',
            dark ? 'text-white' : 'text-forest-900',
          )}
        >
          {plan.name}
        </h3>
        {dark ? (
          <span className="rounded-full bg-green-400 px-3 py-1 text-xs font-bold text-forest-950">
            {labels.popular}
          </span>
        ) : null}
      </div>
      {plan.audience ? (
        <p className={cn('mt-2 text-sm', dark ? 'text-white/70' : 'text-slate-600')}>
          {plan.audience}
        </p>
      ) : null}
      <div className={cn('mt-7 border-y py-5', dark ? 'border-white/10' : 'border-slate-100')}>
        {price ? (
          <>
            <p
              className={cn(
                'text-xs tracking-wide uppercase rtl:tracking-normal',
                dark ? 'text-white/60' : 'text-slate-500',
              )}
            >
              {labels.from}
            </p>
            <p
              className={cn('mt-1 text-2xl font-bold', dark ? 'text-green-400' : 'text-forest-900')}
            >
              <bdi>
                {labels.currency} {price}
              </bdi>{' '}
              <span className={cn('text-sm font-normal', dark ? 'text-white/60' : 'text-slate-500')}>
                {plan.priceNote || labels.perMonth}
              </span>
            </p>
          </>
        ) : (
          <p className={cn('text-2xl font-bold', dark ? 'text-green-400' : 'text-forest-900')}>
            {labels.price}
          </p>
        )}
      </div>
      <ul className="mt-6 flex-1 space-y-3">
        {(plan.highlights ?? []).map((f, i) => (
          <li
            key={f.id ?? i}
            className={cn('flex items-start gap-3 text-sm', dark ? 'text-white/85' : 'text-slate-700')}
          >
            <Check
              aria-hidden
              className={cn('mt-0.5 size-4 shrink-0', dark ? 'text-green-400' : 'text-green-600')}
            />
            {f.text}
          </li>
        ))}
      </ul>
      <ButtonAnchor href={whatsappHref} variant={dark ? 'primary' : 'solid'} className="mt-8 w-full">
        <WhatsAppIcon />
        {labels.cta}
        <span className="sr-only">: {plan.name}</span>
      </ButtonAnchor>
    </article>
  )
}
