import { ArrowRight, CircleCheck } from 'lucide-react'
import Image from 'next/image'
import { getTranslations } from 'next-intl/server'

import { AskAssistant } from '@/components/assistant/ask-assistant'
import { headerCopy } from '@/components/blocks/header-copy'
import { WhatsAppButton } from '@/components/blocks/whatsapp-button'
import { DprsMark } from '@/components/brand/dprs-mark'
import { DprsDashboardPreview } from '@/components/dprs/dashboard-preview'
import { ButtonLink } from '@/components/ui/button'
import { GlowBlobs } from '@/components/ui/glow'
import { Eyebrow, Heading, Lede } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import { mediaUrl, rel } from '@/lib/cms'
import { routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'
import type { DprsBlock, Media } from '@/payload-types'

/**
 * DPRS spotlight: Charge+'s own client-visibility platform, included in every plan. Shows an
 * uploaded screenshot when the block has one, otherwise an illustrative dashboard.
 */
export async function DprsSpotlight({ locale, block }: { locale: string; block?: Partial<DprsBlock> }) {
  const t = await getTranslations({ locale, namespace: 'Dprs' })
  const settings = await getSettings(locale)
  const ta = await getTranslations({ locale, namespace: 'Assistant.ask' })
  const h = headerCopy(block, t)
  const cmsPoints = block?.points?.map((p) => p.text).filter(Boolean) ?? []
  const points = cmsPoints.length ? cmsPoints : (t.raw('points') as string[])
  const showPageLink = block?.showPageLink ?? true
  // Arabic pages show the Arabic UI when one is uploaded.
  const media = (locale === 'ar' && block?.screenshotAr) || block?.screenshot
  const shot = mediaUrl(media, 'hero')
  const shotAlt = rel<Media>(media)?.alt || t('screenshotAlt')

  return (
    <Section id="dprs" tone="deep" className="overflow-hidden">
      <GlowBlobs
        blobs={[
          { className: '-end-40 -top-24 size-[32rem]', color: 'var(--color-green-500)', opacity: 0.3 },
          {
            className: '-start-40 -bottom-48 size-[28rem]',
            color: 'var(--color-teal-400)',
            opacity: 0.14,
            delay: -7,
          },
        ]}
      />
      <div className="grid items-center gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div>
          <div className="mb-6 flex items-center gap-3">
            <DprsMark className="size-11" />
            <Eyebrow tone="dark" className="mb-0">
              {h.eyebrow}
            </Eyebrow>
          </div>
          <Heading tone="dark" size="lg" lead={h.lead} accent={h.accent} accentBreak />
          <Lede tone="dark">{h.lede}</Lede>
          <ul className="mt-8 space-y-3.5">
            {points.map((p) => (
              <li key={p} className="flex gap-3 text-white/85">
                <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-green-400" />
                {p}
              </li>
            ))}
          </ul>
          <div className="mt-10 flex flex-wrap items-center gap-3">
            {showPageLink ? (
              <ButtonLink href={routes.dprs} size="lg">
                {t('cta')}
                <ArrowRight
                  aria-hidden
                  className="transition-transform group-hover/btn:translate-x-1 rtl:-scale-x-100 rtl:group-hover/btn:-translate-x-1"
                />
              </ButtonLink>
            ) : null}
            <WhatsAppButton href={settings.wa(t('whatsappMessage'))} label={t('demo')} />
          </div>
          <AskAssistant
            locale={locale}
            source="dprs"
            tone="dark"
            label={ta('dprs')}
            question={ta('dprsQuestion')}
            className="mt-4"
          />
          <p className="mt-6 text-sm text-white/55">{t('includedNote')}</p>
        </div>

        <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
          {shot ? (
            <div className="overflow-hidden rounded-2xl border border-white/10 shadow-2xl">
              <Image src={shot} alt={shotAlt} width={1600} height={1000} className="h-auto w-full" />
            </div>
          ) : (
            <DprsDashboardPreview locale={locale} />
          )}
        </div>
      </div>
    </Section>
  )
}
