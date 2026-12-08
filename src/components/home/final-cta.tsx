import { ArrowUpRight, Phone } from 'lucide-react'
import { getTranslations } from 'next-intl/server'

import { WhatsAppIcon } from '@/components/icons/social'
import { ButtonAnchor } from '@/components/ui/button'
import { Container } from '@/components/ui/container'
import { GlowBlobs, PlusGrid } from '@/components/ui/glow'
import { Heading } from '@/components/ui/heading'
import { getSettings } from '@/lib/settings'
import { telHref } from '@/lib/site'
import type { CtaBlock } from '@/payload-types'

/** Closing CTA band. Also the target of "Free IT assessment" links until Phase 3's form page. */
export async function FinalCta({
  locale,
  block,
  whatsappMessage,
}: {
  locale: string
  block?: Partial<CtaBlock>
  /** Pre-filled WhatsApp message (e.g. naming the service the visitor is reading about). */
  whatsappMessage?: string
}) {
  const t = await getTranslations({ locale, namespace: 'FinalCta' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const settings = await getSettings(locale)
  const phone = settings.phones[0]
  return (
    <section id="get-started" className="bg-forest-950 px-3 pb-20 sm:px-4 sm:pb-28">
      <Container className="relative isolate overflow-hidden rounded-[2rem] border border-white/10 bg-forest-925 px-6 py-16 text-center text-white sm:px-12 sm:py-24">
        <GlowBlobs
          blobs={[
            {
              className: '-start-24 -top-40 size-[30rem]',
              color: 'var(--color-green-500)',
              opacity: 0.5,
            },
            {
              className: '-end-24 -bottom-48 size-[30rem]',
              color: 'var(--color-green-400)',
              opacity: 0.3,
              delay: -7,
            },
          ]}
        />
        <PlusGrid className="mask-radial" />
        <Heading
          tone="dark"
          size="xl"
          align="center"
          lead={block?.lead || t('lead')}
          accent={block?.accent || t('accent')}
          accentBreak
        />
        <p className="mx-auto mt-6 max-w-xl text-lg text-white/75">{block?.body || t('body')}</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <ButtonAnchor
            href={settings.wa(whatsappMessage || tc('whatsapp.defaultMessage'))}
            variant="whatsapp"
            size="lg"
          >
            <WhatsAppIcon />
            {tc('cta.whatsapp')}
            <ArrowUpRight aria-hidden className="rtl:-scale-x-100" />
          </ButtonAnchor>
          {/* Phase 3: link to /free-it-assessment (form). Until then it opens WhatsApp. */}
          <ButtonAnchor
            href={settings.wa(tc('whatsapp.assessmentMessage'))}
            variant="outline"
            size="lg"
          >
            {t('assessment')}
          </ButtonAnchor>
        </div>
        {phone ? (
          <p className="mt-8 flex items-center justify-center gap-2 text-sm text-white/65">
            <Phone aria-hidden className="size-4 text-green-400" />
            {t('or')}
            <a
              href={telHref(phone)}
              className="font-semibold text-white hover:text-green-400"
              dir="ltr"
            >
              {phone}
            </a>
          </p>
        ) : null}
      </Container>
    </section>
  )
}
