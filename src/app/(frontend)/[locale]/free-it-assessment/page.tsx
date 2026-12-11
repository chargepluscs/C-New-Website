import { CalendarCheck, ClipboardList, PhoneCall, ShieldCheck } from 'lucide-react'
import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { PageHero } from '@/components/blocks/page-hero'
import { WhatsAppButton } from '@/components/blocks/whatsapp-button'
import { AssessmentForm, type AssessmentLabels } from '@/components/forms/assessment-form'
import { getKitLabels, governorateLabels } from '@/components/forms/labels'
import { Section } from '@/components/ui/section'
import {
  BEST_TIMES,
  CONTACT_METHODS,
  INDUSTRIES,
  IT_SUPPORT,
  PAIN_POINTS,
  SERVERS,
  SITE_COUNTS,
  VISIT_TYPES,
} from '@/lib/forms/schemas/assessment'
import { pageMetadata } from '@/lib/metadata'
import { routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'Assessment' })
  return pageMetadata({ locale, path: routes.assessment, title: t('metaTitle'), description: t('metaDescription') })
}

/** /free-it-assessment (§12.2 Stage 10): the site's secondary call to action. */
export default async function AssessmentPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'Assessment' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const [{ labels: kit, phone }, settings, governorates] = await Promise.all([
    getKitLabels(locale),
    getSettings(locale),
    governorateLabels(locale),
  ])

  const opts = (key: keyof AssessmentLabels['options'], values: readonly string[]) =>
    Object.fromEntries(values.map((v) => [v, t(`options.${key}.${v}`)]))
  const labels: AssessmentLabels = {
    send: t('send'),
    choose: t('choose'),
    prefilled: t('prefilled'),
    steps: {
      progress: t.raw('steps.progress') as string,
      titles: t.raw('steps.titles') as string[],
      next: t('steps.next'),
      back: t('steps.back'),
    },
    fields: Object.fromEntries(
      (
        [
          'company',
          'industry',
          'companySize',
          'sites',
          'governorate',
          'itSupport',
          'devices',
          'servers',
          'painPoints',
          'painPointsHint',
          'notes',
          'name',
          'jobTitle',
          'email',
          'phone',
          'preferredContact',
          'bestTime',
          'visitType',
        ] as const
      ).map((k) => [k, t(`fields.${k}`)]),
    ) as AssessmentLabels['fields'],
    options: {
      industry: opts('industry', INDUSTRIES),
      sites: opts('sites', SITE_COUNTS),
      itSupport: opts('itSupport', IT_SUPPORT),
      servers: opts('servers', SERVERS),
      painPoints: opts('painPoints', PAIN_POINTS),
      preferredContact: opts('preferredContact', CONTACT_METHODS),
      bestTime: opts('bestTime', BEST_TIMES),
      visitType: opts('visitType', VISIT_TYPES),
    },
    governorates,
    phone,
    thanksTitle: t('thanksTitle'),
    thanksText: t.raw('thanksText') as string,
    thanksWhatsapp: t('thanksWhatsapp'),
    whatsappMessage: (t.raw('whatsappMessage') as string).replace(/[⁦-⁩]/g, ''),
  }
  const steps = t.raw('next.items') as string[]
  const icons = [PhoneCall, CalendarCheck, ClipboardList]

  return (
    <>
      <PageHero
        crumbs={[{ label: tc('home'), href: '/' }, { label: t('eyebrow') }]}
        crumbsLabel={tc('breadcrumbs')}
        eyebrow={t('eyebrow')}
        lead={t('lead')}
        accent={t('accent')}
        lede={t('lede')}
      />
      <Section tone="mint" id="assessment">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-10 lg:col-span-8">
            <h2 className="mb-6 text-2xl font-bold text-forest-900">{t('formTitle')}</h2>
            <AssessmentForm locale={locale} kit={kit} labels={labels} whatsappNumber={settings.whatsappNumber} />
          </div>
          <aside className="lg:col-span-4">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 lg:sticky lg:top-28">
              <h2 className="text-lg font-bold text-forest-900">{t('next.title')}</h2>
              <ol className="mt-5 space-y-5">
                {steps.map((text, i) => {
                  const Icon = icons[i] ?? ClipboardList
                  return (
                    <li key={i} className="flex gap-4">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint-100 text-green-700">
                        <Icon aria-hidden className="size-5" />
                      </span>
                      <span className="pt-2 text-sm leading-relaxed text-slate-700">{text}</span>
                    </li>
                  )
                })}
              </ol>
              <p className="mt-6 flex gap-2 border-t border-slate-100 pt-5 text-sm text-slate-600">
                <ShieldCheck aria-hidden className="size-5 shrink-0 text-green-600" />
                {t('next.free')}
              </p>
              <WhatsAppButton
                href={settings.wa(tc('whatsapp.assessmentMessage'))}
                label={tc('cta.whatsapp')}
                size="md"
                className="mt-6 w-full"
              />
            </div>
          </aside>
        </div>
      </Section>
    </>
  )
}
