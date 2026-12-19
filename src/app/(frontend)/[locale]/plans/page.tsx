import { Check, Minus } from 'lucide-react'
import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { FaqSection } from '@/components/blocks/faq'
import { AskAssistant } from '@/components/assistant/ask-assistant'
import { PageHero } from '@/components/blocks/page-hero'
import { WhatsAppButton } from '@/components/blocks/whatsapp-button'
import { ButtonLink } from '@/components/ui/button'
import { FinalCta } from '@/components/home/final-cta'
import { PlansTeaser } from '@/components/home/plans-teaser'
import { SectionHeader } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import { getFaqs, getPlanFeatures, getPlans, rel } from '@/lib/cms'
import { pageMetadata } from '@/lib/metadata'
import { routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'
import { cn } from '@/lib/utils'
import type { Plan, PlanFeature } from '@/payload-types'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'PlansPage' })
  return pageMetadata({ locale, path: routes.plans, title: t('title'), description: t('lede') })
}

export default async function PlansPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'PlansPage' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const ta = await getTranslations({ locale, namespace: 'Assistant.ask' })
  const [settings, plans, features, faqs] = await Promise.all([
    getSettings(locale),
    getPlans(locale),
    getPlanFeatures(locale),
    getFaqs(locale, 'plans'),
  ])

  // Comparison rows grouped by their "group" label, in sort order.
  const groups: { name: string; rows: PlanFeature[] }[] = []
  for (const f of features) {
    const name = f.group ?? ''
    const g = groups.find((x) => x.name === name)
    if (g) g.rows.push(f)
    else groups.push({ name, rows: [f] })
  }

  const cell = (feature: PlanFeature, plan: Plan) => {
    const v = feature.values?.find((x) => rel<Plan>(x.plan)?.id === plan.id || x.plan === plan.id)
    if (!v || v.availability === 'excluded')
      return (
        <>
          <Minus aria-hidden className="mx-auto size-5 text-slate-300" />
          <span className="sr-only">{t('excluded')}</span>
        </>
      )
    if (v.availability === 'text' && v.note) return <span className="text-sm text-forest-900">{v.note}</span>
    return (
      <>
        <Check aria-hidden className="mx-auto size-5 text-green-600" />
        <span className="sr-only">{t('included')}</span>
        {v.note ? <span className="mt-1 block text-xs text-slate-500">{v.note}</span> : null}
      </>
    )
  }

  return (
    <>
      <PageHero
        crumbs={[{ label: tc('home'), href: '/' }, { label: t('title') }]}
        crumbsLabel={tc('breadcrumbs')}
        eyebrow={t('eyebrow')}
        lead={t('lead')}
        accent={t('accent')}
        lede={t('lede')}
        actions={
          <>
            <WhatsAppButton
              href={settings.wa(tc('whatsapp.assessmentMessage'))}
              label={tc('cta.whatsapp')}
            />
            <ButtonLink href={routes.assessment} variant="outline" size="lg">
              {tc('cta.assessment')}
            </ButtonLink>
          </>
        }
      />
      <PlansTeaser locale={locale} block={{ showCompareLink: false }} />
      <div className="relative z-10 -mt-12 flex justify-center bg-mint-50 px-4 pb-14 sm:-mt-16">
        <AskAssistant locale={locale} source="plans" label={ta('plans')} question={ta('plansQuestion')} />
      </div>

      {groups.length && plans.length ? (
        <Section tone="light" id="compare">
          <SectionHeader eyebrow={t('compareEyebrow')} lead={t('compareLead')} accent={t('compareAccent')} />
          {/* Scrolls sideways on phones; the feature column stays visible. */}
          <div
            className="relative -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0"
            role="region"
            aria-label={t('compareLead')}
            tabIndex={0}
          >
            <table className="w-full min-w-[40rem] border-separate border-spacing-0 text-start">
              <caption className="sr-only">{t('tableCaption')}</caption>
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="sticky start-0 z-10 w-2/5 bg-white py-4 pe-4 text-start text-sm font-semibold text-slate-500"
                  >
                    {t('feature')}
                  </th>
                  {plans.map((p) => (
                    <th
                      key={p.id}
                      scope="col"
                      dir="auto"
                      className={cn(
                        'px-3 py-4 text-center text-lg font-extrabold text-forest-900',
                        p.popular && 'rounded-t-2xl bg-mint-50',
                      )}
                    >
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              {groups.map((g) => (
                <tbody key={g.name}>
                  {g.name ? (
                    <tr>
                      <th
                        scope="colgroup"
                        colSpan={plans.length + 1}
                        className="sticky start-0 bg-white pt-8 pb-3 text-start text-xs font-semibold tracking-[0.14em] text-green-700 uppercase rtl:tracking-normal"
                      >
                        {g.name}
                      </th>
                    </tr>
                  ) : null}
                  {g.rows.map((f) => (
                    <tr key={f.id}>
                      <th
                        scope="row"
                        className="sticky start-0 z-10 border-t border-slate-100 bg-white py-4 pe-4 text-start text-[0.95rem] font-medium text-slate-700"
                      >
                        {f.label}
                        {f.description ? (
                          <span className="mt-0.5 block text-xs font-normal text-slate-500">
                            {f.description}
                          </span>
                        ) : null}
                      </th>
                      {plans.map((p) => (
                        <td
                          key={p.id}
                          className={cn(
                            'border-t border-slate-100 px-3 py-4 text-center',
                            p.popular && 'bg-mint-50',
                          )}
                        >
                          {cell(f, p)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
          <p className="mt-6 text-sm text-slate-500">{t('note')}</p>
        </Section>
      ) : null}

      <FaqSection locale={locale} faqs={faqs} tone="mint" />
      <FinalCta locale={locale} />
    </>
  )
}
