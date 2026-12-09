import { getTranslations } from 'next-intl/server'

import { ContactForm, type ContactFormLabels } from '@/components/forms/contact-form'
import { getKitLabels } from '@/components/forms/labels'
import { SectionHeader } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import { CONTACT_COUNTRIES, CONTACT_TOPICS } from '@/lib/forms/schemas/contact'
import { getSettings } from '@/lib/settings'
import type { ContactFormBlock } from '@/payload-types'

import { headerCopy } from './header-copy'
import { WhatsAppButton } from './whatsapp-button'

/** "Send a message" section with the contact form (page-builder block `contactForm`). */
export async function ContactFormSection({
  locale,
  block,
}: {
  locale: string
  block?: Partial<ContactFormBlock>
}) {
  const t = await getTranslations({ locale, namespace: 'ContactForm' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const [{ labels: kit, phone }, settings] = await Promise.all([getKitLabels(locale), getSettings(locale)])
  const h = headerCopy(block, t)
  const wa = settings.wa(tc('whatsapp.defaultMessage'))

  const labels: ContactFormLabels = {
    fields: {
      name: t('fields.name'),
      email: t('fields.email'),
      phone: t('fields.phone'),
      company: t('fields.company'),
      country: t('fields.country'),
      topic: t('fields.topic'),
      message: t('fields.message'),
    },
    topics: Object.fromEntries(CONTACT_TOPICS.map((k) => [k, t(`topics.${k}`)])) as ContactFormLabels['topics'],
    countries: Object.fromEntries(
      CONTACT_COUNTRIES.map((k) => [k, t(`countries.${k}`)]),
    ) as ContactFormLabels['countries'],
    send: t('send'),
    phone,
  }

  return (
    <Section id="contact-form" tone="mint">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionHeader eyebrow={h.eyebrow} lead={h.lead} accent={h.accent} lede={h.lede} className="mb-8 sm:mb-8" />
          <p className="text-slate-600">{t('aside')}</p>
          <WhatsAppButton href={wa} label={tc('cta.whatsapp')} size="md" className="mt-5" />
          <p className="mt-8 text-sm text-slate-500">{t('privacy')}</p>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-10 lg:col-span-7">
          <ContactForm locale={locale} kit={kit} labels={labels} whatsappHref={wa} />
        </div>
      </div>
    </Section>
  )
}
