import { getTranslations } from 'next-intl/server'

import { iconFor } from '@/components/icons/icon-map'
import { IconBadge } from '@/components/ui/card'
import { SectionHeader } from '@/components/ui/heading'
import { Reveal } from '@/components/ui/reveal'
import { isDarkTone, Section, type SectionTone } from '@/components/ui/section'
import { cn } from '@/lib/utils'
import type { FeaturesBlock } from '@/payload-types'

import { headerCopy } from './header-copy'

/** Feature grid: icon cards with a title and a short text (e.g. what the DPRS portal shows). */
export async function FeaturesSection({ locale, block }: { locale: string; block: FeaturesBlock }) {
  const t = await getTranslations({ locale, namespace: 'Features' })
  const items = block.items ?? []
  if (!items.length) return null
  const h = headerCopy(block, t)
  const tone = (block.tone ?? 'light') as SectionTone
  const dark = isDarkTone(tone)

  return (
    <Section id={block.anchor || undefined} tone={tone}>
      {h.lead ? (
        <SectionHeader
          align="center"
          tone={dark ? 'dark' : 'light'}
          eyebrow={h.eyebrow}
          lead={h.lead}
          accent={h.accent}
          lede={h.lede}
        />
      ) : null}
      <ul className={cn('grid gap-4 sm:grid-cols-2', items.length % 3 === 0 ? 'lg:grid-cols-3' : 'lg:grid-cols-4')}>
        {items.map((item, i) => {
          const Icon = iconFor(item.icon)
          return (
            <Reveal as="li" key={item.id ?? i} delay={(i % 3) * 80} className="h-full">
              <div
                className={cn(
                  'flex h-full flex-col rounded-2xl p-6 sm:p-7',
                  dark
                    ? 'border border-white/10 bg-white/[0.04]'
                    : 'border border-slate-200 bg-white shadow-soft',
                )}
              >
                <IconBadge tone={dark ? 'dark' : 'light'}>
                  <Icon aria-hidden />
                </IconBadge>
                <h3 className={cn('mt-6 text-lg font-bold', dark ? 'text-white' : 'text-forest-900')}>
                  {item.title}
                </h3>
                {item.body ? (
                  <p
                    className={cn(
                      'mt-3 text-[0.95rem] leading-relaxed',
                      dark ? 'text-white/70' : 'text-slate-600',
                    )}
                  >
                    {item.body}
                  </p>
                ) : null}
              </div>
            </Reveal>
          )
        })}
      </ul>
    </Section>
  )
}
