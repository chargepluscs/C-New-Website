import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { PageHero } from '@/components/blocks/page-hero'
import { getKitLabels } from '@/components/forms/labels'
import { HealthCheckQuiz, type QuizLabels } from '@/components/health-check/quiz'
import { Section } from '@/components/ui/section'
import { ar } from '@/lib/health-check/ar'
import { en } from '@/lib/health-check/en'
import { pageMetadata } from '@/lib/metadata'
import { routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'HealthCheckQuiz' })
  return pageMetadata({ locale, path: routes.healthCheck, title: t('metaTitle'), description: t('metaDescription') })
}

/** /it-health-check (§12.2 Stage 11, DRAFT questions): score at once, full report by email. */
export default async function HealthCheckPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'HealthCheckQuiz' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const [{ labels: kit }, settings] = await Promise.all([getKitLabels(locale), getSettings(locale)])

  const labels: QuizLabels = {
    start: t('start'),
    facts: t.raw('facts') as string[],
    progress: t.raw('progress') as string,
    why: t('why'),
    back: t('back'),
    next: t('next'),
    seeScore: t('seeScore'),
    scoreTitle: t('scoreTitle'),
    outOf: t('outOf'),
    unlockTitle: t('unlockTitle'),
    unlockText: t('unlockText'),
    fields: {
      name: t('fields.name'),
      email: t('fields.email'),
      company: t('fields.company'),
      companySize: t('fields.companySize'),
    },
    choose: t('choose'),
    send: t('send'),
    areasTitle: t('areasTitle'),
    tones: { green: t('tones.green'), amber: t('tones.amber'), red: t('tones.red') },
    prioritiesTitle: t('prioritiesTitle'),
    noPriorities: t('noPriorities'),
    fixedBy: t('fixedBy'),
    book: t('book'),
    whatsapp: t('whatsapp'),
    whatsappMessage: t.raw('whatsappMessage') as string,
    emailed: t('emailed'),
    retake: t('retake'),
  }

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
      <Section tone="mint" id="quiz">
        <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-10">
          <HealthCheckQuiz
            locale={locale}
            copy={locale === 'ar' ? ar : en}
            labels={labels}
            kit={kit}
            whatsappNumber={settings.whatsappNumber}
          />
        </div>
      </Section>
    </>
  )
}
