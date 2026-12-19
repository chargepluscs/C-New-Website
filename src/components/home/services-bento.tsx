import { ArrowRight } from 'lucide-react'
import { getTranslations } from 'next-intl/server'

import { PlusMark } from '@/components/brand/plus-mark'
import { headerCopy } from '@/components/blocks/header-copy'
import { iconFor } from '@/components/icons/icon-map'
import { BentoGrid, BentoItem } from '@/components/ui/bento'
import { ButtonLink } from '@/components/ui/button'
import { IconBadge } from '@/components/ui/card'
import { PlusGrid } from '@/components/ui/glow'
import { SectionHeader } from '@/components/ui/heading'
import { Reveal } from '@/components/ui/reveal'
import { Section } from '@/components/ui/section'
import { Link } from '@/i18n/navigation'
import { getServices } from '@/lib/cms'
import { routes } from '@/lib/routes'
import { cn } from '@/lib/utils'
import type { ServicesBlock } from '@/payload-types'

/**
 * Services bento. Tile sizes come from each service (CMS); the order should fill a 4-column
 * grid without gaps (lg = 2×2, wide = 2×1). `showAllLink` is off on the /services page itself.
 */
export async function ServicesBento({
  locale,
  block,
  showAllLink = true,
  bare = false,
}: {
  locale: string
  block?: Partial<ServicesBlock>
  showAllLink?: boolean
  /** Grid only, no section heading (when the page hero already says it). */
  bare?: boolean
}) {
  const t = await getTranslations({ locale, namespace: 'Services' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const services = await getServices(locale)
  if (!services.length) return null
  const h = headerCopy(block, t)

  return (
    <Section id="services" tone="mint">
      {bare ? (
        <h2 className="sr-only">{h.eyebrow}</h2>
      ) : (
        <SectionHeader
          eyebrow={h.eyebrow}
          lead={h.lead}
          accent={h.accent}
          lede={h.lede}
          action={
            showAllLink ? (
              <ButtonLink href={routes.services} variant="outline-dark">
                {t('cta')}
              </ButtonLink>
            ) : null
          }
        />
      )}

      <BentoGrid>
        {services.map((s, i) => {
          const Icon = iconFor(s.icon)
          const dark = Boolean(s.featured)
          const size = s.size ?? 'sm'
          const allPoints = s.points?.map((p) => p.text) ?? []
          const points = dark ? allPoints : []
          const chips = dark ? [] : allPoints.slice(0, size === 'sm' ? 2 : 3)
          return (
            <BentoItem key={s.id} size={size}>
              <Reveal delay={(i % 4) * 70} className="h-full">
                <article
                  className={cn(
                    'group relative flex h-full flex-col overflow-hidden rounded-3xl p-6 transition duration-300 hover:-translate-y-1 sm:p-7',
                    dark
                      ? 'bg-forest-950 text-white hover:shadow-glow'
                      : 'border border-mint-200 bg-gradient-to-br from-white via-white to-mint-50 shadow-soft hover:border-green-500/50 hover:shadow-lg',
                    size === 'wide' && 'sm:flex-row sm:items-start sm:gap-6',
                  )}
                >
                  {dark ? (
                    <>
                      <PlusGrid className="opacity-60 [mask-image:linear-gradient(to_bottom,transparent,black)]" />
                      <div
                        aria-hidden
                        className="glow-blob -end-24 -top-24 size-72 [--blob-color:var(--color-green-500)] [--blob-opacity:0.45]"
                      />
                    </>
                  ) : (
                    <>
                      {/* Accent bar, big faded icon and index: decoration for light tiles. */}
                      <span
                        aria-hidden
                        className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-green-600 via-green-400 to-teal-400 transition-transform duration-500 group-hover:scale-x-100 rtl:origin-right"
                      />
                      <Icon
                        aria-hidden
                        className="pointer-events-none absolute -end-6 -bottom-6 size-36 text-forest-900/[0.04] transition duration-500 group-hover:-rotate-6 group-hover:text-green-600/[0.08]"
                      />
                    </>
                  )}
                  <div className="relative flex items-start justify-between gap-4">
                    <IconBadge
                      tone={dark ? 'dark' : 'light'}
                      className={cn(
                        'transition duration-300 group-hover:scale-105 group-hover:-rotate-3',
                        dark
                          ? 'size-14 [&_svg]:size-7'
                          : 'size-13 bg-forest-950 text-green-400 shadow-[0_10px_24px_-10px_rgb(0_224_112/0.6)] [&_svg]:size-6',
                      )}
                    >
                      <Icon aria-hidden />
                    </IconBadge>
                    <span
                      aria-hidden
                      className={cn(
                        'font-serif text-3xl italic',
                        dark ? 'text-white/20' : 'text-forest-900/15 group-hover:text-green-600/40',
                        size === 'wide' && 'sm:hidden',
                      )}
                    >
                      {String(i + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <div
                    className={cn(
                      'relative flex flex-1 flex-col',
                      dark
                        ? 'mt-8 justify-end lg:mt-auto lg:pt-16'
                        : size === 'wide'
                          ? 'mt-5 sm:mt-0'
                          : 'mt-5',
                    )}
                  >
                    <h3
                      className={cn(
                        'font-bold',
                        dark ? 'text-2xl text-white sm:text-3xl' : 'text-lg text-forest-900',
                      )}
                    >
                      {/* Stretched link: the whole card is clickable. */}
                      <Link
                        href={routes.service(s.slug)}
                        className="after:absolute after:inset-0 after:content-['']"
                      >
                        {s.title}
                      </Link>
                    </h3>
                    <p
                      className={cn(
                        'mt-3 text-[0.95rem] leading-relaxed',
                        dark ? 'max-w-md text-white/70' : 'text-slate-600',
                      )}
                    >
                      {s.summary}
                    </p>
                    {points.length ? (
                      <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                        {points.map((p) => (
                          <li key={p} className="flex items-start gap-2.5 text-sm text-white/85">
                            <PlusMark className="mt-0.5 size-3.5 shrink-0 text-green-400" />
                            {p}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {chips.length ? (
                      <ul className="mt-4 flex flex-wrap gap-1.5">
                        {chips.map((p) => (
                          <li
                            key={p}
                            className="rounded-full border border-mint-200 bg-mint-50 px-2.5 py-1 text-xs font-medium text-forest-800"
                          >
                            {p}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    <span
                      aria-hidden
                      className={cn(
                        'mt-auto inline-flex items-center gap-3 pt-6 text-sm font-semibold',
                        dark ? 'text-green-400' : 'text-forest-900 group-hover:text-green-700',
                      )}
                    >
                      {tc('learnMore')}
                      <span
                        className={cn(
                          'grid size-8 place-items-center rounded-full transition duration-300',
                          dark
                            ? 'bg-green-400/15 group-hover:bg-green-400 group-hover:text-forest-950'
                            : 'bg-mint-100 text-green-700 group-hover:bg-green-500 group-hover:text-white',
                        )}
                      >
                        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
                      </span>
                    </span>
                  </div>
                </article>
              </Reveal>
            </BentoItem>
          )
        })}
      </BentoGrid>
    </Section>
  )
}
