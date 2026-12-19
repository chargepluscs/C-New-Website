import { CalendarCheck, Check, Timer, Users } from 'lucide-react'
import type { ReactNode } from 'react'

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
  visits: string
  visitsDetail: string
  users: string
  usersValue: string
  usersDetail: string
  response: string
  responseValue: string
  responseDetail: string
  /** "EGP 320 per user at 25 users", or empty. */
  perUser: string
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
  const visits = (plan.scheduledVisits ?? 0) + (plan.onCallVisits ?? 0)
  const price = plan.priceFromEgp
    ? new Intl.NumberFormat(`${locale}-u-nu-latn`).format(plan.priceFromEgp)
    : null
  return (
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
      {plan.tagline ? (
        <p
          className={cn(
            'text-xs font-semibold tracking-[0.14em] uppercase rtl:tracking-normal',
            dark ? 'text-green-400' : 'text-green-700',
          )}
        >
          {plan.tagline}
        </p>
      ) : null}
      <div className="mt-1 flex items-center justify-between gap-3">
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
              <span
                className={cn('text-sm font-normal', dark ? 'text-white/60' : 'text-slate-500')}
              >
                {plan.priceNote || labels.perMonth}
              </span>
            </p>
            {labels.perUser ? (
              <p className={cn('mt-1 text-xs', dark ? 'text-white/60' : 'text-slate-500')}>
                <bdi>{labels.perUser}</bdi>
              </p>
            ) : null}
          </>
        ) : (
          <p className={cn('text-2xl font-bold', dark ? 'text-green-400' : 'text-forest-900')}>
            {labels.price}
          </p>
        )}
      </div>
      {visits || plan.userLimit || plan.criticalResponseMinutes ? (
        <dl
          className={cn(
            'mt-5 grid grid-cols-3 divide-x overflow-hidden rounded-2xl text-center rtl:divide-x-reverse',
            dark
              ? 'divide-white/10 bg-white/5 ring-1 ring-white/10'
              : 'divide-mint-200 bg-mint-50 ring-1 ring-mint-200',
          )}
        >
          {visits ? (
            <Stat
              dark={dark}
              icon={<CalendarCheck aria-hidden className="size-4" />}
              label={labels.visits}
              value={String(visits)}
              detail={labels.visitsDetail}
            />
          ) : null}
          {plan.userLimit ? (
            <Stat
              dark={dark}
              icon={<Users aria-hidden className="size-4" />}
              label={labels.users}
              value={labels.usersValue}
              detail={labels.usersDetail}
            />
          ) : null}
          {plan.criticalResponseMinutes ? (
            <Stat
              dark={dark}
              icon={<Timer aria-hidden className="size-4" />}
              label={labels.response}
              value={labels.responseValue}
              detail={labels.responseDetail}
            />
          ) : null}
        </dl>
      ) : null}
      <ul className="mt-6 flex-1 space-y-3">
        {(plan.highlights ?? []).map((f, i) => (
          <li
            key={f.id ?? i}
            className={cn(
              'flex items-start gap-3 text-sm',
              dark ? 'text-white/85' : 'text-slate-700',
            )}
          >
            <Check
              aria-hidden
              className={cn('mt-0.5 size-4 shrink-0', dark ? 'text-green-400' : 'text-green-600')}
            />
            {f.text}
          </li>
        ))}
      </ul>
      <ButtonAnchor
        href={whatsappHref}
        variant={dark ? 'primary' : 'solid'}
        className="mt-8 w-full"
      >
        <WhatsAppIcon />
        {labels.cta}
        <span className="sr-only">: {plan.name}</span>
      </ButtonAnchor>
    </article>
  )
}

function Stat({
  dark,
  icon,
  label,
  value,
  detail,
}: {
  dark: boolean
  icon: ReactNode
  label: string
  value: string
  detail?: string
}) {
  return (
    <div className="flex flex-col items-center px-2 py-3">
      <dt
        className={cn(
          'flex items-center gap-1 text-[0.68rem] font-semibold tracking-wide uppercase rtl:tracking-normal',
          dark ? 'text-white/60' : 'text-slate-500',
        )}
      >
        <span className={dark ? 'text-green-400' : 'text-green-600'}>{icon}</span>
        {label}
      </dt>
      <dd className={cn('mt-1 text-xl font-extrabold', dark ? 'text-white' : 'text-forest-900')}>
        <bdi>{value}</bdi>
      </dd>
      {detail ? (
        <dd
          className={cn('text-[0.68rem] leading-tight', dark ? 'text-white/55' : 'text-slate-500')}
        >
          {detail}
        </dd>
      ) : null}
    </div>
  )
}
