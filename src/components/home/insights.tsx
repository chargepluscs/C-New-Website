import { ArrowRight, Download } from 'lucide-react'
import { getTranslations } from 'next-intl/server'

import { iconMap } from '@/components/icons/icon-map'
import { ButtonAnchor, ButtonLink } from '@/components/ui/button'
import { PlusGrid } from '@/components/ui/glow'
import { SectionHeader } from '@/components/ui/heading'
import { Reveal } from '@/components/ui/reveal'
import { Section } from '@/components/ui/section'
import { guides, posts } from '@/content/home'
import { Link } from '@/i18n/navigation'
import { isLive, routes } from '@/lib/routes'
import { whatsappHref } from '@/lib/site'

export async function Insights({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'Insights' })
  const tw = await getTranslations({ locale, namespace: 'Common.whatsapp' })
  const date = new Intl.DateTimeFormat(`${locale}-u-nu-latn`, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <Section id="insights" tone="light">
      <SectionHeader
        eyebrow={t('eyebrow')}
        lead={t('lead')}
        accent={t('accent')}
        action={
          isLive(routes.insights) ? (
            <ButtonLink href={routes.insights} variant="outline-dark">
              {t('cta')}
            </ButtonLink>
          ) : null
        }
      />
      <div className="grid gap-5 lg:grid-cols-3">
        {/* PLACEHOLDER posts: titles only — the articles are written in Phase 2. */}
        {posts.map((p, i) => {
          const href = routes.insight(p.id)
          return (
            <Reveal
              as="article"
              key={p.id}
              delay={i * 80}
              className="group relative flex flex-col rounded-3xl border border-slate-200 bg-white p-7 shadow-soft transition hover:-translate-y-1 hover:border-green-500/40 hover:shadow-lg"
            >
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span className="rounded-full bg-mint-100 px-3 py-1 font-semibold text-green-700">
                  {t(`posts.${p.id}.category`)}
                </span>
                <time dateTime={p.date}>{date.format(new Date(p.date))}</time>
              </div>
              <h3 className="mt-6 text-xl leading-snug font-bold text-forest-900">
                {isLive(href) ? (
                  <Link href={href} className="after:absolute after:inset-0 after:content-['']">
                    {t(`posts.${p.id}.title`)}
                  </Link>
                ) : (
                  t(`posts.${p.id}.title`)
                )}
              </h3>
              <p className="mt-3 flex-1 text-[0.95rem] leading-relaxed text-slate-600">
                {t(`posts.${p.id}.excerpt`)}
              </p>
              <p className="mt-6 flex items-center justify-between text-sm text-slate-500">
                {t('minRead', { minutes: p.minutes })}
                {isLive(href) ? (
                  <ArrowRight
                    aria-hidden
                    className="size-4 text-green-600 transition-transform group-hover:translate-x-1 rtl:-scale-x-100"
                  />
                ) : null}
              </p>
            </Reveal>
          )
        })}
      </div>

      <h3 className="mt-16 mb-6 text-sm font-semibold tracking-[0.14em] text-slate-500 uppercase rtl:tracking-normal">
        {t('guidesTitle')}
      </h3>
      <div className="grid gap-5 md:grid-cols-2">
        {/* PLACEHOLDER guides. Phase 3: gated download form; until then requested via WhatsApp. */}
        {guides.map((g) => {
          const Icon = iconMap[g.icon]
          const title = t(`guides.${g.id}.title`)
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
                <h4 className="text-lg font-bold">{title}</h4>
                <p className="mt-1.5 text-sm text-white/70">{t(`guides.${g.id}.body`)}</p>
              </div>
              <ButtonAnchor
                href={whatsappHref(tw('guideMessage', { guide: title }))}
                variant="outline"
                size="sm"
                className="self-start sm:self-center"
              >
                <Download aria-hidden />
                {t('guideCta')}
                <span className="sr-only">: {title}</span>
              </ButtonAnchor>
            </article>
          )
        })}
      </div>
    </Section>
  )
}
