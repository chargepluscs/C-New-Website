import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react'
import { getTranslations } from 'next-intl/server'

import { DprsMark } from '@/components/brand/dprs-mark'
import { PlusMark } from '@/components/brand/plus-mark'
import { socialIcons, socialLabels, WhatsAppIcon } from '@/components/icons/social'
import { ButtonAnchor, ButtonLink } from '@/components/ui/button'
import { Container } from '@/components/ui/container'
import { GlowBlobs, PlusGrid } from '@/components/ui/glow'
import { Eyebrow } from '@/components/ui/heading'
import { Typewriter } from '@/components/ui/typewriter'
import { Link } from '@/i18n/navigation'
import type { HeroBlock } from '@/payload-types'
import { routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'
import type { SocialNetwork } from '@/lib/site'

export async function Hero({ locale, block }: { locale: string; block?: HeroBlock }) {
  const t = await getTranslations({ locale, namespace: 'Hero' })
  const td = await getTranslations({ locale, namespace: 'Dprs' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const settings = await getSettings(locale)
  const cmsWords = block?.words?.map((w) => w.word).filter(Boolean) ?? []
  const words = cmsWords.length ? cmsWords : (t.raw('words') as string[])
  const prefix = block?.typedPrefix ?? t('typedPrefix')
  const trustCount = block?.trustCount ?? 0

  return (
    <section className="relative isolate flex min-h-[100svh] items-center overflow-hidden bg-forest-950 pt-36 pb-28 text-white sm:pt-40">
      <GlowBlobs />
      <PlusGrid className="mask-radial" />
      <PlusMark className="pointer-events-none absolute -end-24 top-1/2 -z-10 hidden size-[34rem] -translate-y-1/2 text-white/[0.035] lg:block" />

      <Container className="relative">
        <Eyebrow tone="dark">{block?.eyebrow || t('eyebrow')}</Eyebrow>

        <h1 className="font-extrabold tracking-tight uppercase rtl:font-bold rtl:tracking-normal">
          <span className="block text-[clamp(2.75rem,10vw,7.5rem)] leading-[0.95]">
            {block?.headline || t('headline')}
          </span>
          {/* Fixed-size, contained line: typing never shifts or re-lays-out the rest of the page. */}
          <span className="mt-2 flex h-[1.2em] w-full items-baseline gap-x-3 overflow-hidden text-[clamp(2.1rem,7.6vw,6rem)] leading-[1.15] whitespace-nowrap [contain:strict]">
            {prefix ? (
              <span
                aria-hidden
                className="font-serif text-[0.8em] font-normal text-white/75 normal-case italic rtl:font-arabic rtl:not-italic"
              >
                {prefix}
              </span>
            ) : null}
            <Typewriter words={words} className="text-green-400 normal-case ltr:uppercase" />
          </span>
          <span className="sr-only">{block?.srWords || t('srWords')}</span>
        </h1>

        <p className="mt-6 max-w-3xl text-2xl text-white/90 ltr:font-serif ltr:italic sm:text-4xl rtl:font-normal rtl:text-green-300">
          {block?.accent || t('accent')}
        </p>
        <p className="mt-6 max-w-xl text-base text-pretty text-white/70 sm:text-lg">
          {block?.body || t('body')}
        </p>

        {/* DPRS, the platform included in every plan */}
        <Link
          href={routes.dprs}
          className="group mt-7 inline-flex max-w-full items-center gap-2.5 rounded-full border border-green-400/25 bg-green-400/[0.07] py-1.5 ps-2 pe-4 text-sm text-white/85 transition hover:border-green-400/60 hover:bg-green-400/15"
        >
          <DprsMark className="size-6 shrink-0" />
          <span className="text-pretty">{td('heroLine')}</span>
          <ArrowRight
            aria-hidden
            className="size-4 shrink-0 text-green-400 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
          />
        </Link>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <ButtonAnchor
            href={settings.wa(tc('whatsapp.defaultMessage'))}
            variant="whatsapp"
            size="lg"
          >
            <WhatsAppIcon />
            {tc('cta.whatsapp')}
            <ArrowUpRight aria-hidden className="rtl:-scale-x-100" />
          </ButtonAnchor>
          <ButtonLink href={routes.assessment} variant="outline" size="lg">
            {tc('cta.assessment')}
          </ButtonLink>
        </div>

        {trustCount > 0 ? (
          <p className="mt-8 flex items-center gap-2.5 text-sm text-white/65">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-green-400 opacity-60" />
              <span className="relative inline-flex size-2.5 rounded-full bg-green-400" />
            </span>
            {t('trust', { count: trustCount })}
          </p>
        ) : null}
      </Container>

      {/* Scroll-down button */}
      <a
        href="#clients"
        aria-label={t('scroll')}
        className="group absolute bottom-8 start-1/2 grid size-13 -translate-x-1/2 place-items-center rounded-full border border-white/20 text-white/80 transition hover:border-green-400 hover:text-green-400 rtl:translate-x-1/2"
      >
        <ArrowDown
          aria-hidden
          className="size-5 transition-transform group-hover:translate-y-0.5 motion-safe:animate-bounce"
        />
      </a>

      {/* Vertical social rail */}
      <div className="absolute end-6 top-1/2 hidden -translate-y-1/2 flex-col items-center gap-4 xl:flex">
        <span className="text-xs tracking-[0.25em] text-white/50 uppercase [writing-mode:vertical-rl] rtl:tracking-normal">
          {t('followUs')}
        </span>
        <span aria-hidden className="h-12 w-px bg-white/20" />
        <ul className="flex flex-col gap-1">
          {(Object.keys(settings.socials) as SocialNetwork[]).map((n) => {
            const Icon = socialIcons[n]
            return (
              <li key={n}>
                <a
                  href={settings.socials[n]}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={socialLabels[n]}
                  className="grid size-9 place-items-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-green-400"
                >
                  <Icon className="size-4" />
                </a>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
