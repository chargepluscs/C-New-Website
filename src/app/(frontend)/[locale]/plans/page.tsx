import { Check, Minus } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { FaqSection } from '@/components/blocks/faq'
import { AskAssistant } from '@/components/assistant/ask-assistant'
import { PageHero } from '@/components/blocks/page-hero'
import { WhatsAppButton } from '@/components/blocks/whatsapp-button'
import { ButtonLink } from '@/components/ui/button'
import { FinalCta } from '@/components/home/final-cta'
import { PlansTeaser } from '@/components/home/plans-teaser'
import { StepUpSection } from '@/components/plans/step-up-section'
import { VisitsSection } from '@/components/plans/visits-section'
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
  const tp = await getTranslations({ locale, namespace: 'Plans' })
  const ta = await getTranslations({ locale, namespace: 'Assistant.ask' })
  const [settings, plans, features, faqs] = await Promise.all([
    getSettings(locale),
    getPlans(locale),
    getPlanFeatures(locale),
    getFaqs(locale, 'plans'),
  ])

  const valueOf = (feature: PlanFeature, plan: Plan) =>
    feature.values?.find((x) => rel<Plan>(x.plan)?.id === plan.id || x.plan === plan.id)
  /** A row differs when not every plan has the same availability and note. */
  const differs = (f: PlanFeature) =>
    new Set(
      plans.map((p) => {
        const v = valueOf(f, p)
        return `${v?.availability ?? 'excluded'}|${v?.note ?? ''}`
      }),
    ).size > 1
  // DPRS, the headline edge, leads the "in every plan" grid.
  const inEveryPlan = features
    .filter((f) => plans.every((p) => valueOf(f, p)?.availability === 'included'))
    .sort((a, b) => Number(b.slug === 'feature-dprs') - Number(a.slug === 'feature-dprs'))

  // Comparison rows grouped by their "group" label, in sort order.
  const groups: { name: string; rows: PlanFeature[]; anyDiffers: boolean }[] = []
  for (const f of features) {
    const name = f.group ?? ''
    const g = groups.find((x) => x.name === name)
    if (g) g.rows.push(f)
    else groups.push({ name, rows: [f], anyDiffers: false })
  }
  for (const g of groups) g.anyDiffers = g.rows.some(differs)
  const num = (n: number) => new Intl.NumberFormat(`${locale}-u-nu-latn`).format(n)
  // Hidden while "show only what differs" is ticked.
  const sameRow = 'group-has-[#diff-only:checked]/cmp:hidden'

  const cell = (feature: PlanFeature, plan: Plan): ReactNode => {
    const v = valueOf(feature, plan)
    if (!v || v.availability === 'excluded')
      return (
        <>
          <Minus aria-hidden className="mx-auto size-5 text-slate-300" />
          <span className="sr-only">{t('excluded')}</span>
        </>
      )
    if (v.availability === 'text' && v.note)
      return (
        <span className={cn('text-sm text-forest-900', differs(feature) && 'font-semibold')}>
          {v.note}
        </span>
      )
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
        <AskAssistant
          locale={locale}
          source="plans"
          label={ta('plans')}
          question={ta('plansQuestion')}
        />
      </div>

      <VisitsSection locale={locale} plans={plans} />
      <StepUpSection locale={locale} plans={plans} />

      {inEveryPlan.length && plans.length > 1 ? (
        <Section tone="mint" id="every-plan">
          <SectionHeader
            eyebrow={t('everyEyebrow')}
            lead={t('everyLead')}
            accent={t('everyAccent')}
            lede={t('everyLede')}
          />
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {inEveryPlan.map((f) => (
              <li
                key={f.id}
                className="flex items-start gap-3 rounded-2xl border border-mint-200 bg-white p-4 shadow-soft"
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-green-600 text-white">
                  <Check aria-hidden className="size-4" strokeWidth={3} />
                </span>
                <span>
                  <span className="block font-semibold text-forest-900">{f.label}</span>
                  {f.description ? (
                    <span className="mt-0.5 block text-sm text-slate-500">{f.description}</span>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {groups.length && plans.length ? (
        <Section tone="light" id="compare">
          <div className="group/cmp">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <SectionHeader
                eyebrow={t('compareEyebrow')}
                lead={t('compareLead')}
                accent={t('compareAccent')}
              />
              <label className="mb-10 inline-flex cursor-pointer items-center gap-3 rounded-full border border-slate-200 bg-white py-2 ps-2 pe-4 text-sm font-semibold text-forest-900 shadow-soft select-none has-focus-visible:ring-2 has-focus-visible:ring-green-500">
                <input id="diff-only" type="checkbox" className="peer sr-only" />
                <span
                  aria-hidden
                  className="relative h-6 w-11 rounded-full bg-slate-200 transition-colors peer-checked:bg-green-600 after:absolute after:top-0.5 after:start-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5 rtl:peer-checked:after:-translate-x-5"
                />
                {t('diffOnly')}
              </label>
            </div>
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
                        {p.priceFromEgp ? (
                          <span className="mt-1 block text-sm font-semibold text-green-700">
                            <bdi>
                              {tp('currency')} {num(p.priceFromEgp)}
                            </bdi>{' '}
                            <span className="font-normal text-slate-500">{tp('perMonth')}</span>
                          </span>
                        ) : null}
                        {p.priceFromEgp && p.userLimit ? (
                          <span className="block text-xs font-normal text-slate-500">
                            <bdi>
                              {t('perUserShort', {
                                currency: tp('currency'),
                                amount: num(Math.round(p.priceFromEgp / p.userLimit)),
                              })}
                            </bdi>
                          </span>
                        ) : null}
                      </th>
                    ))}
                  </tr>
                </thead>
                {groups.map((g) => (
                  <tbody key={g.name}>
                    {g.name ? (
                      <tr className={cn(!g.anyDiffers && sameRow)}>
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
                      <tr key={f.id} className={cn(!differs(f) && sameRow)}>
                        <th
                          scope="row"
                          className="sticky start-0 z-10 border-t border-slate-100 bg-white py-4 pe-4 text-start text-[0.95rem] font-medium text-slate-700"
                        >
                          {differs(f) ? (
                            <span
                              className="me-2 inline-block size-2 rounded-full bg-green-500 align-middle"
                              title={t('differs')}
                            >
                              <span className="sr-only">{t('differs')}: </span>
                            </span>
                          ) : null}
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
            <p className="mt-6 flex items-center gap-2 text-sm text-slate-500">
              <span aria-hidden className="inline-block size-2 rounded-full bg-green-500" />
              {t('differs')}
            </p>
            <p className="mt-2 text-sm text-slate-500">{t('note')}</p>
          </div>
        </Section>
      ) : null}

      <FaqSection locale={locale} faqs={faqs} tone="mint" />
      <FinalCta locale={locale} />
    </>
  )
}
