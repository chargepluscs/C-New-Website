import {
  Activity,
  ArrowUpRight,
  Atom,
  Cable,
  CalendarCheck,
  Camera,
  ChartColumn,
  ClipboardList,
  CodeXml,
  Cpu,
  DatabaseBackup,
  FileText,
  GraduationCap,
  Headset,
  HardHat,
  Laptop,
  MailCheck,
  MonitorSmartphone,
  PackageCheck,
  PhoneCall,
  Rocket,
  Ruler,
  ScanSearch,
  ShieldCheck,
  UserPlus,
  Warehouse,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import Image from 'next/image'
import { getTranslations } from 'next-intl/server'

import { CheckList } from '@/components/blocks/check-list'
import { DynamicIcon } from '@/components/icons/dynamic-icon'
import { RichText } from '@/components/rich-text'
import { Eyebrow, Heading } from '@/components/ui/heading'
import { Reveal } from '@/components/ui/reveal'
import { PlusGrid } from '@/components/ui/glow'
import { Section } from '@/components/ui/section'
import { getPartners, mediaUrl } from '@/lib/cms'
import { cn } from '@/lib/utils'
import type { Partner, Service } from '@/payload-types'

/** Icons for each service's "What's included" rows, by position (same in every language). */
const scopeIcons: Record<string, LucideIcon[]> = {
  'managed-it': [Headset, HardHat, Activity, ChartColumn],
  network: [Ruler, Cable, FileText],
  'help-desk': [MonitorSmartphone, Laptop, UserPlus],
  'call-center': [PhoneCall, Headset, Rocket],
  surveillance: [ScanSearch, Camera, Wrench],
  cybersecurity: [ShieldCheck, Laptop, MailCheck, DatabaseBackup, Atom],
  'software-solutions': [ClipboardList, CodeXml, GraduationCap],
  maintenance: [Warehouse, Cpu, PackageCheck, CalendarCheck, ShieldCheck],
}

/** The partner a row is delivered with: one whose name appears in the row's text. */
function partnerFor(text: string, partners: Partner[]) {
  const hay = text.toLowerCase()
  return partners.find((p) => p.website && p.name.length >= 4 && hay.includes(p.name.toLowerCase()))
}

/**
 * Overview (summary + key points, sticky on the left) beside the service's Scope:
 * eye-catching numbered cards. With an odd count, the last card is a wide dark highlight.
 */
export async function ServiceScope({ service, locale }: { service: Service; locale: string }) {
  const t = await getTranslations({ locale, namespace: 'ServicesPage' })
  const partners = await getPartners(locale)
  const items = service.included ?? []
  const points = service.points?.map((p) => p.text) ?? []
  if (!items.length && !service.body && !points.length) return null
  const icons = scopeIcons[service.slug] ?? []
  const oddLast = items.length % 2 === 1

  return (
    <Section tone="light" id="scope" className="overflow-hidden">
      <PlusGrid tone="light" className="[mask-image:linear-gradient(to_bottom,black,transparent_40%)]" />
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
        {/* Summary, on the left */}
        <aside className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <Eyebrow>{t('overviewEyebrow')}</Eyebrow>
            {service.body ? (
              <RichText data={service.body} locale={locale} className="text-[0.98rem]" />
            ) : (
              <p className="text-lg text-slate-600">{service.summary}</p>
            )}
            {points.length ? (
              <div className="mt-8 rounded-3xl border border-mint-200 bg-mint-50 p-6">
                <h3 className="flex items-center gap-3 text-sm font-semibold tracking-[0.14em] text-forest-900 uppercase rtl:tracking-normal">
                  <span className="grid size-9 place-items-center rounded-lg bg-forest-950 text-green-400 [&_svg]:size-4.5">
                    <DynamicIcon name={service.icon} aria-hidden />
                  </span>
                  {t('atAGlance')}
                </h3>
                <CheckList items={points} className="mt-5 text-[0.95rem]" />
              </div>
            ) : null}
          </div>
        </aside>

        {/* Scope, the focus */}
        {items.length ? (
          <div className="lg:col-span-8">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
              <div>
                <Eyebrow>{t('includedEyebrow')}</Eyebrow>
                <Heading lead={t('includedLead')} accent={t('includedAccent')} size="md" />
              </div>
              <div className="flex items-center gap-3 rounded-2xl bg-forest-950 px-5 py-3 text-white shadow-glow">
                <span className="font-serif text-4xl leading-none text-green-400 italic">
                  {String(items.length).padStart(2, '0')}
                </span>
                <span className="max-w-[9rem] text-xs leading-snug text-white/70">{t('scopeCount')}</span>
              </div>
            </div>

            <ol className="grid gap-5 sm:grid-cols-2">
              {items.map((item, i) => {
                const Icon = icons[i]
                const highlight = oddLast && i === items.length - 1
                const partner = partnerFor(`${item.title} ${item.body ?? ''}`, partners)
                const logo = partner ? mediaUrl(partner.logo, 'thumbnail') : null
                return (
                  <Reveal
                    as="li"
                    key={item.id ?? i}
                    delay={(i % 2) * 90}
                    className={cn(highlight && 'sm:col-span-2')}
                  >
                    <article
                      className={cn(
                        'group relative flex h-full flex-col overflow-hidden rounded-3xl p-7 transition duration-300 hover:-translate-y-1 sm:p-8',
                        highlight
                          ? 'bg-forest-950 text-white hover:shadow-glow'
                          : 'border border-mint-200 bg-gradient-to-b from-white to-mint-50/70 shadow-soft hover:border-green-500/50 hover:shadow-lg',
                      )}
                    >
                      {highlight ? (
                        <>
                          <PlusGrid className="opacity-50 [mask-image:linear-gradient(to_left,black,transparent)]" />
                          <div
                            aria-hidden
                            className="glow-blob -end-20 -top-24 size-72 [--blob-color:var(--color-green-500)] [--blob-opacity:0.45]"
                          />
                        </>
                      ) : null}
                      {/* Accent bar that grows on hover */}
                      <span
                        aria-hidden
                        className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-green-600 via-green-400 to-teal-400 transition-transform duration-500 group-hover:scale-x-100 rtl:origin-right"
                      />
                      <span
                        aria-hidden
                        className={cn(
                          'pointer-events-none absolute end-6 top-4 font-serif text-6xl italic transition-colors duration-300',
                          highlight ? 'text-white/10' : 'text-forest-900/[0.07] group-hover:text-green-600/20',
                        )}
                      >
                        {String(i + 1).padStart(2, '0')}
                      </span>

                      <div className={cn('relative', highlight && 'sm:flex sm:items-start sm:gap-8')}>
                        <span
                          className={cn(
                            'grid size-14 shrink-0 place-items-center rounded-2xl transition duration-300 group-hover:scale-105 group-hover:-rotate-3 [&_svg]:size-7',
                            highlight
                              ? 'bg-green-400/15 text-green-400 ring-1 ring-green-400/40'
                              : 'bg-forest-950 text-green-400 shadow-[0_10px_24px_-10px_rgb(0_224_112/0.6)]',
                          )}
                        >
                          {Icon ? <Icon aria-hidden /> : <DynamicIcon name={service.icon} aria-hidden />}
                        </span>
                        <div className={cn('mt-6', highlight && 'sm:mt-0 sm:flex-1')}>
                          <h3 className={cn('text-xl font-bold', highlight ? 'text-white sm:text-2xl' : 'text-forest-900')}>
                            {item.title}
                          </h3>
                          {item.body ? (
                            <p
                              className={cn(
                                'mt-3 leading-relaxed',
                                highlight ? 'max-w-2xl text-white/70' : 'text-[0.95rem] text-slate-600',
                              )}
                            >
                              {item.body}
                            </p>
                          ) : null}
                          {partner?.website ? (
                            <div className="mt-6 flex flex-wrap items-center gap-4">
                              {logo ? (
                                <span className="inline-flex h-11 items-center rounded-xl bg-white px-4">
                                  <Image
                                    src={logo}
                                    alt={partner.name}
                                    width={120}
                                    height={32}
                                    className="h-6 w-auto object-contain"
                                  />
                                </span>
                              ) : null}
                              <a
                                href={partner.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={cn(
                                  'relative z-10 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition',
                                  highlight
                                    ? 'bg-green-400 text-forest-950 hover:bg-green-300'
                                    : 'bg-forest-950 text-green-400 hover:bg-forest-900',
                                )}
                              >
                                {t('visitPartner', { name: partner.name })}
                                <ArrowUpRight aria-hidden className="size-4 rtl:-scale-x-100" />
                              </a>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </article>
                  </Reveal>
                )
              })}
            </ol>
          </div>
        ) : null}
      </div>
    </Section>
  )
}
