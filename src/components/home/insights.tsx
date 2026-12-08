import { Download } from 'lucide-react'
import { getTranslations } from 'next-intl/server'

import { headerCopy } from '@/components/blocks/header-copy'
import { PostCard } from '@/components/cards/post-card'
import { iconFor } from '@/components/icons/icon-map'
import { ButtonAnchor, ButtonLink } from '@/components/ui/button'
import { PlusGrid } from '@/components/ui/glow'
import { SectionHeader } from '@/components/ui/heading'
import { Reveal } from '@/components/ui/reveal'
import { Section } from '@/components/ui/section'
import { getGuides, getPosts } from '@/lib/cms'
import { routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'
import type { InsightsBlock } from '@/payload-types'

export async function Insights({ locale, block }: { locale: string; block?: Partial<InsightsBlock> }) {
  const t = await getTranslations({ locale, namespace: 'Insights' })
  const tw = await getTranslations({ locale, namespace: 'Common.whatsapp' })
  const settings = await getSettings(locale)
  const posts = await getPosts(locale, 3)
  const guides = block?.showGuides === false ? [] : (await getGuides(locale)).slice(0, 2)
  if (!posts.length && !guides.length) return null
  const h = headerCopy(block, t)

  return (
    <Section id="insights" tone="light">
      <SectionHeader
        eyebrow={h.eyebrow}
        lead={h.lead}
        accent={h.accent}
        lede={h.lede}
        action={
          <ButtonLink href={routes.insights} variant="outline-dark">
            {t('cta')}
          </ButtonLink>
        }
      />
      <div className="grid gap-5 lg:grid-cols-3">
        {posts.map((p, i) => (
          <Reveal key={p.id} delay={i * 80} className="h-full">
            <PostCard
              post={p}
              locale={locale}
              minReadLabel={t('minRead', { minutes: p.readingMinutes ?? 5 })}
            />
          </Reveal>
        ))}
      </div>

      {guides.length ? (
        <>
          <h3 className="mt-16 mb-6 text-sm font-semibold tracking-[0.14em] text-slate-500 uppercase rtl:tracking-normal">
            {t('guidesTitle')}
          </h3>
          <div className="grid gap-5 md:grid-cols-2">
            {/* Phase 3: gated download form. Until then guides are requested via WhatsApp. */}
            {guides.map((g) => {
              const Icon = iconFor(g.icon)
              return (
                <article
                  key={g.id}
                  className="relative isolate flex flex-col gap-6 overflow-hidden rounded-3xl bg-forest-950 p-7 text-white sm:flex-row sm:items-center sm:p-8"
                >
                  <PlusGrid className="opacity-40" />
                  <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-green-400/10 text-green-400 ring-1 ring-green-400/25">
                    <Icon aria-hidden className="size-8" />
                  </span>
                  <div className="flex-1">
                    <h4 className="text-lg font-bold">{g.title}</h4>
                    <p className="mt-1.5 text-sm text-white/70">{g.summary}</p>
                  </div>
                  <ButtonAnchor
                    href={settings.wa(tw('guideMessage', { guide: g.title }))}
                    variant="outline"
                    size="sm"
                    className="self-start sm:self-center"
                  >
                    <Download aria-hidden />
                    {t('guideCta')}
                    <span className="sr-only">: {g.title}</span>
                  </ButtonAnchor>
                </article>
              )
            })}
          </div>
        </>
      ) : null}
    </Section>
  )
}
