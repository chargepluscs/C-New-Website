import { Briefcase, Mail, MapPin } from 'lucide-react'
import { getTranslations } from 'next-intl/server'

import { RichText } from '@/components/rich-text'
import { ButtonAnchor } from '@/components/ui/button'
import { SectionHeader } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import { getJobs } from '@/lib/cms'
import { getSettings } from '@/lib/settings'
import type { JobsBlock } from '@/payload-types'

import { headerCopy } from './header-copy'
import { WhatsAppButton } from './whatsapp-button'

/** Open roles as expandable cards. Applying is by email or WhatsApp until Phase 3's form. */
export async function JobsSection({ locale, block }: { locale: string; block?: Partial<JobsBlock> }) {
  const t = await getTranslations({ locale, namespace: 'Careers' })
  const [jobs, settings] = await Promise.all([getJobs(locale), getSettings(locale)])
  // Careers switched off in SiteSettings: no open roles anywhere on the site.
  if (!settings.showCareers) return null
  const h = headerCopy(block, t)
  return (
    <Section id="open-roles" tone="light">
      <SectionHeader eyebrow={h.eyebrow} lead={h.lead} accent={h.accent} lede={h.lede} />
      {jobs.length ? (
        <ul className="space-y-4">
          {jobs.map((job) => {
            const subject = t('applySubject', { role: job.title })
            return (
              <li key={job.id}>
                <details className="group rounded-3xl border border-slate-200 bg-white shadow-soft open:border-green-500/40">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-4 rounded-3xl p-6 sm:p-8 [&::-webkit-details-marker]:hidden">
                    <span>
                      <span className="block text-xl font-bold text-forest-900">{job.title}</span>
                      <span className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin aria-hidden className="size-4 text-green-600" />
                          {job.location}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Briefcase aria-hidden className="size-4 text-green-600" />
                          {t(`types.${job.employmentType ?? 'full-time'}`)}
                          {job.department ? ` · ${job.department}` : ''}
                        </span>
                      </span>
                    </span>
                    <span className="rounded-full border border-forest-900/20 px-4 py-2 text-sm font-semibold text-forest-900 group-open:hidden">
                      {t('details')}
                    </span>
                  </summary>
                  <div className="border-t border-slate-100 px-6 pt-6 pb-8 sm:px-8">
                    <p className="text-lg text-slate-700">{job.summary}</p>
                    <RichText data={job.description} locale={locale} className="mt-6" />
                    <div className="mt-8 flex flex-wrap gap-3">
                      <ButtonAnchor
                        href={`mailto:${settings.careersEmail}?subject=${encodeURIComponent(subject)}`}
                        variant="solid"
                        target={undefined}
                        rel={undefined}
                      >
                        <Mail aria-hidden />
                        {t('applyEmail')}
                      </ButtonAnchor>
                      <WhatsAppButton
                        size="md"
                        href={settings.wa(t('applyWhatsapp', { role: job.title }))}
                        label={t('applyWhatsappLabel')}
                      />
                    </div>
                  </div>
                </details>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="rounded-3xl border border-dashed border-slate-300 p-8 text-center text-slate-600">
          {t('noRoles', { email: settings.careersEmail })}
        </p>
      )}
    </Section>
  )
}
