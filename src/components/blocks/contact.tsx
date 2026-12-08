import { ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react'
import { getTranslations } from 'next-intl/server'

import { CoverageMap } from '@/components/home/coverage-map'
import { WhatsAppIcon } from '@/components/icons/social'
import { SectionHeader } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import { getSettings } from '@/lib/settings'
import { telHref, whatsappHref } from '@/lib/site'
import type { ContactBlock } from '@/payload-types'

import { headerCopy } from './header-copy'

/** Contact channels (WhatsApp per country, phones, email) + office cards + coverage map. */
export async function ContactSection({
  locale,
  block,
}: {
  locale: string
  block?: Partial<ContactBlock>
}) {
  const t = await getTranslations({ locale, namespace: 'Contact' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const s = await getSettings(locale)
  const h = headerCopy(block, t)
  const msg = tc('whatsapp.defaultMessage')
  const channels = [
    { key: 'egypt', number: s.whatsapp.egypt },
    { key: 'ksa', number: s.whatsapp.ksa },
    { key: 'uae', number: s.whatsapp.uae },
  ].filter((c, i, all) => all.findIndex((x) => x.number === c.number) === i)

  const card =
    'flex items-start gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-soft transition hover:border-green-500/40 hover:shadow-lg'

  return (
    <>
      <Section id="contact-channels" tone="light">
        <SectionHeader eyebrow={h.eyebrow} lead={h.lead} accent={h.accent} lede={h.lede} />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {channels.map((c) => (
            <li key={c.key}>
              <a
                href={whatsappHref(msg, c.number)}
                target="_blank"
                rel="noopener noreferrer"
                className={card}
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-whatsapp text-forest-950">
                  <WhatsAppIcon className="size-6" />
                </span>
                <span>
                  <span className="block font-semibold text-forest-900">
                    {channels.length > 1 ? t(`whatsapp.${c.key}`) : t('whatsapp.default')}
                  </span>
                  <span dir="ltr" className="mt-1 block text-slate-600">
                    +{c.number}
                  </span>
                  <span className="sr-only">({tc('externalLink')})</span>
                </span>
              </a>
            </li>
          ))}
          {s.phones.map((p) => (
            <li key={p}>
              <a href={telHref(p)} className={card}>
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-mint-100 text-green-700">
                  <Phone aria-hidden className="size-6" />
                </span>
                <span>
                  <span className="block font-semibold text-forest-900">{t('call')}</span>
                  <span dir="ltr" className="mt-1 block text-slate-600">
                    {p}
                  </span>
                </span>
              </a>
            </li>
          ))}
          <li>
            <a href={`mailto:${s.email}`} className={card}>
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-mint-100 text-green-700">
                <Mail aria-hidden className="size-6" />
              </span>
              <span>
                <span className="block font-semibold text-forest-900">{t('email')}</span>
                <span className="mt-1 block break-all text-slate-600">{s.email}</span>
              </span>
            </a>
          </li>
        </ul>

        {s.offices.length ? (
          <>
            <h2 className="mt-20 mb-8 text-3xl font-extrabold tracking-tight text-forest-900 uppercase rtl:font-bold rtl:tracking-normal">
              {t('offices')}
            </h2>
            <ul className="grid gap-4 md:grid-cols-3">
              {s.offices.map((o) => (
                <li
                  key={o.city}
                  className="flex flex-col rounded-3xl border border-slate-200 bg-mint-50 p-7"
                >
                  <MapPin aria-hidden className="size-6 text-green-600" />
                  <h3 className="mt-4 text-xl font-bold text-forest-900">{o.city}</h3>
                  {o.role ? <p className="text-sm font-medium text-green-700">{o.role}</p> : null}
                  {o.address ? (
                    <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-slate-600">
                      {o.address}
                    </p>
                  ) : null}
                  {o.phone ? (
                    <a
                      href={telHref(o.phone)}
                      dir="ltr"
                      className="mt-3 text-sm font-semibold text-forest-900 hover:text-green-700"
                    >
                      {o.phone}
                    </a>
                  ) : null}
                  {o.mapUrl ? (
                    <a
                      href={o.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-semibold text-green-700 hover:underline"
                    >
                      {t('directions')}
                      <ArrowUpRight aria-hidden className="size-4 rtl:-scale-x-100" />
                      <span className="sr-only">
                        : {o.city} ({tc('externalLink')})
                      </span>
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </Section>
      <CoverageMap locale={locale} offices={s.offices} showList={false} />
    </>
  )
}
