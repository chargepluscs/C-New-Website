import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'

import { Container } from '@/components/ui/container'
import { GlowBlobs, PlusGrid } from '@/components/ui/glow'
import { Eyebrow, Heading } from '@/components/ui/heading'
import { BreadcrumbJsonLd } from '@/components/seo/breadcrumb-json-ld'
import { Link } from '@/i18n/navigation'
import type { Crumb } from '@/lib/structured-data'

export type { Crumb }

/**
 * Dark hero for inner pages: breadcrumbs, eyebrow, h1 (bold lead + editorial accent), lede,
 * actions and an optional aside (image, metric…).
 */
export function PageHero({
  eyebrow,
  lead,
  accent,
  lede,
  actions,
  aside,
  crumbs,
  crumbsLabel,
  children,
}: {
  eyebrow?: ReactNode
  lead: ReactNode
  accent?: ReactNode
  lede?: ReactNode
  actions?: ReactNode
  aside?: ReactNode
  crumbs?: Crumb[]
  crumbsLabel?: string
  children?: ReactNode
}) {
  return (
    <section className="relative isolate overflow-hidden bg-forest-950 pt-36 pb-16 text-white sm:pt-44 sm:pb-24">
      <GlowBlobs
        blobs={[
          {
            className: '-start-40 -top-48 size-[32rem]',
            color: 'var(--color-green-500)',
            opacity: 0.45,
          },
          {
            className: '-end-32 top-1/3 size-[26rem]',
            color: 'var(--color-green-400)',
            opacity: 0.22,
            delay: -6,
          },
        ]}
      />
      <PlusGrid className="mask-radial" />
      <Container className="relative">
        {crumbs?.length ? (
          <nav aria-label={crumbsLabel} className="mb-8">
            <BreadcrumbJsonLd crumbs={crumbs} />
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-white/60">
              {crumbs.map((c, i) => (
                <li key={i} className="flex items-center gap-1.5">
                  {i > 0 ? (
                    <ChevronRight aria-hidden className="size-3.5 text-white/35 rtl:-scale-x-100" />
                  ) : null}
                  {c.href ? (
                    <Link href={c.href} className="hover:text-green-400">
                      {c.label}
                    </Link>
                  ) : (
                    <span aria-current="page" className="text-white/85">
                      {c.label}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        ) : null}
        <div className={aside ? 'grid items-center gap-12 lg:grid-cols-5' : ''}>
          <div className={aside ? 'lg:col-span-3' : 'max-w-4xl'}>
            {eyebrow ? <Eyebrow tone="dark">{eyebrow}</Eyebrow> : null}
            <Heading as="h1" tone="dark" size="lg" lead={lead} accent={accent} />
            {lede ? (
              <p className="mt-6 max-w-2xl text-lg text-pretty text-white/75 sm:text-xl">{lede}</p>
            ) : null}
            {actions ? <div className="mt-9 flex flex-wrap items-center gap-3">{actions}</div> : null}
            {children}
          </div>
          {aside ? <div className="lg:col-span-2">{aside}</div> : null}
        </div>
      </Container>
    </section>
  )
}
