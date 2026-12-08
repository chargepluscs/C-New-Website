import { ArrowRight, CircleAlert, CircleCheck } from 'lucide-react'
import { getTranslations } from 'next-intl/server'

import { ButtonAnchor } from '@/components/ui/button'
import { GlowBlobs } from '@/components/ui/glow'
import { Eyebrow, Heading, Lede } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import { headerCopy } from '@/components/blocks/header-copy'
import { getSettings } from '@/lib/settings'
import type { HealthCheckBlock } from '@/payload-types'

const checks = [
  { id: 'backups', ok: true },
  { id: 'endpoint', ok: true },
  { id: 'mfa', ok: false },
  { id: 'updates', ok: false },
] as const

const SCORE = 72 // illustrative only

export async function HealthCheck({
  locale,
  block,
}: {
  locale: string
  block?: Partial<HealthCheckBlock>
}) {
  const t = await getTranslations({ locale, namespace: 'HealthCheck' })
  const tw = await getTranslations({ locale, namespace: 'Common.whatsapp' })
  const settings = await getSettings(locale)
  const h = headerCopy(block, t)
  const circumference = 2 * Math.PI * 52

  return (
    <Section id="health-check" tone="dark" className="overflow-hidden">
      <GlowBlobs
        blobs={[
          {
            className: '-start-32 top-0 size-[28rem]',
            color: 'var(--color-green-500)',
            opacity: 0.35,
          },
          {
            className: 'end-0 -bottom-48 size-[30rem]',
            color: 'var(--color-teal-400)',
            opacity: 0.15,
            delay: -9,
          },
        ]}
      />
      <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <div>
          <Eyebrow tone="dark">{h.eyebrow}</Eyebrow>
          <Heading tone="dark" size="lg" lead={h.lead} accent={h.accent} accentBreak />
          <Lede tone="dark">{block?.lede || t('body')}</Lede>
          {/* Phase 3: link to /it-health-check (the interactive quiz). Until then it opens WhatsApp. */}
          <ButtonAnchor href={settings.wa(tw('healthCheckMessage'))} size="lg" className="mt-9">
            {t('cta')}
            <ArrowRight
              aria-hidden
              className="transition-transform group-hover/btn:translate-x-1 rtl:-scale-x-100 rtl:group-hover/btn:-translate-x-1"
            />
          </ButtonAnchor>
        </div>

        {/* Illustrative result card (decorative). */}
        <div aria-hidden className="relative mx-auto w-full max-w-md">
          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-7 shadow-2xl backdrop-blur-md sm:p-9">
            <div className="flex items-center gap-6">
              <svg viewBox="0 0 120 120" className="size-32 shrink-0">
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke="rgb(255 255 255 / 0.08)"
                  strokeWidth="10"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke="var(--color-green-400)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  transform="rotate(-90 60 60)"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference * (1 - SCORE / 100)}
                />
                <text
                  x="60"
                  y="70"
                  textAnchor="middle"
                  className="fill-white text-[30px] font-extrabold"
                >
                  {SCORE}
                </text>
              </svg>
              <div>
                <p className="text-xs tracking-wide text-white/60 uppercase rtl:tracking-normal">
                  {t('scoreLabel')}
                </p>
                <p className="mt-2 flex items-center gap-1.5 text-sm text-white/80">
                  <CircleCheck className="size-4 text-green-400" /> 2{' '}
                  <span className="text-white/40">·</span>
                  <CircleAlert className="size-4 text-amber-300" /> 2
                </p>{' '}
              </div>
            </div>
            <ul className="mt-8 space-y-3">
              {checks.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.04] px-4 py-3 text-sm text-white/85"
                >
                  {t(`checks.${c.id}`)}
                  {c.ok ? (
                    <CircleCheck className="size-5 text-green-400" />
                  ) : (
                    <CircleAlert className="size-5 text-amber-300" />
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Section>
  )
}
