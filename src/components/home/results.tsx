import { getTranslations } from 'next-intl/server'

import { headerCopy } from '@/components/blocks/header-copy'
import { Counter } from '@/components/ui/counter'
import { GlowBlobs, PlusGrid } from '@/components/ui/glow'
import { Eyebrow, Heading } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import type { StatsBlock } from '@/payload-types'

export async function Results({ locale, block }: { locale: string; block?: StatsBlock }) {
  const t = await getTranslations({ locale, namespace: 'Results' })
  const stats = block?.items ?? []
  if (!stats.length) return null
  const h = headerCopy(block, t)
  const cols = stats.length >= 5 ? 'lg:grid-cols-5' : stats.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
  return (
    <Section id="results" tone="dark" className="overflow-hidden">
      <GlowBlobs
        blobs={[
          {
            className: 'start-1/4 -top-40 size-[30rem]',
            color: 'var(--color-green-500)',
            opacity: 0.3,
          },
          {
            className: '-end-20 -bottom-40 size-[26rem]',
            color: 'var(--color-green-400)',
            opacity: 0.2,
            delay: -8,
          },
        ]}
      />
      <PlusGrid className="mask-radial" />
      <div className="mb-14 text-center">
        {h.eyebrow ? <Eyebrow tone="dark">{h.eyebrow}</Eyebrow> : null}
        <Heading tone="dark" lead={h.lead} accent={h.accent} align="center" />
      </div>
      <dl
        className={`grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-white/10 bg-white/10 ${cols}`}
      >
        {stats.map((s, i) => (
          <div
            key={s.id ?? i}
            className={`flex flex-col-reverse gap-2 bg-forest-950/90 px-5 py-8 text-center sm:px-6 sm:py-10 ${i === stats.length - 1 && stats.length % 2 === 1 ? 'col-span-2 lg:col-span-1' : ''}`}
          >
            <dt className="text-sm text-white/65">{s.label}</dt>
            <dd className="text-4xl font-extrabold tracking-tight text-green-400 sm:text-5xl">
              <Counter
                value={s.value}
                decimals={s.decimals ?? 0}
                suffix={s.suffix ?? ''}
                locale={locale}
              />
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  )
}
