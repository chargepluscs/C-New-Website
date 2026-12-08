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
          const points = dark ? (s.points?.map((p) => p.text) ?? []) : []
          return (
            <BentoItem key={s.id} size={size}>
              <Reveal delay={(i % 4) * 70} className="h-full">
                <article
                  className={cn(
                    'group relative flex h-full flex-col overflow-hidden rounded-2xl p-6 transition duration-300 sm:p-7',
                    dark
                      ? 'bg-forest-950 text-white hover:shadow-glow'
                      : 'border border-mint-200 bg-white shadow-soft hover:-translate-y-1 hover:border-green-500/40 hover:shadow-lg',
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
                  ) : null}
                  <IconBadge
                    tone={dark ? 'dark' : 'light'}
                    className={cn(dark && 'size-14 [&_svg]:size-7')}
                  >
                    <Icon aria-hidden />
                  </IconBadge>
                  <div
                    className={cn(
                      'flex flex-1 flex-col',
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
                    <span
                      aria-hidden
                      className={cn(
                        'mt-auto inline-flex items-center gap-2 pt-6 text-sm font-semibold',
                        dark ? 'text-green-400' : 'text-green-600',
                      )}
                    >
                      {tc('learnMore')}
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1" />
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
