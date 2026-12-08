import { Plus } from 'lucide-react'
import { getTranslations } from 'next-intl/server'

import { SectionHeader } from '@/components/ui/heading'
import { Section, type SectionTone } from '@/components/ui/section'
import type { Faq } from '@/payload-types'

import { type HeaderFields, headerCopy } from './header-copy'

/**
 * FAQ accordion built on <details>/<summary>: keyboard and screen-reader friendly with no JS.
 * Emits FAQPage structured data.
 */
export async function FaqSection({
  locale,
  faqs,
  block,
  tone = 'light',
  id = 'faq',
}: {
  locale: string
  faqs: Faq[]
  block?: HeaderFields | null
  tone?: SectionTone
  id?: string
}) {
  if (!faqs.length) return null
  const t = await getTranslations({ locale, namespace: 'Faq' })
  const h = headerCopy(block, t)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  }
  return (
    <Section id={id} tone={tone}>
      <div className="grid gap-12 lg:grid-cols-3">
        <SectionHeader
          eyebrow={h.eyebrow}
          lead={h.lead}
          accent={h.accent}
          lede={h.lede}
          className="mb-0 sm:mb-0"
        />
        <div className="divide-y divide-slate-200 border-y border-slate-200 lg:col-span-2">
          {faqs.map((f) => (
            <details key={f.id} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-lg py-5 text-start text-lg font-semibold text-forest-900 [&::-webkit-details-marker]:hidden">
                {f.question}
                <Plus
                  aria-hidden
                  className="size-5 shrink-0 text-green-600 transition-transform duration-300 group-open:rotate-45"
                />
              </summary>
              <p className="pb-6 text-[0.98rem] leading-relaxed whitespace-pre-line text-slate-600">
                {f.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
    </Section>
  )
}
