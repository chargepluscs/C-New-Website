import { Quote } from 'lucide-react'
import { getTranslations } from 'next-intl/server'

import { Carousel } from '@/components/ui/carousel'
import { SectionHeader } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import { testimonials } from '@/content/home'

export async function Testimonials({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'Testimonials' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  return (
    <Section id="testimonials" tone="light">
      <SectionHeader
        eyebrow={t('eyebrow')}
        lead={t('lead')}
        accent={t('accent')}
        className="mb-4 sm:mb-6"
      />
      <Carousel label={t('eyebrow')} prevLabel={tc('previous')} nextLabel={tc('next')}>
        {testimonials.map((id) => (
          <li
            key={id}
            className="w-[88%] shrink-0 snap-start sm:w-[70%] lg:w-[calc((100%-1.25rem)/2)]"
          >
            {/* PLACEHOLDER testimonial — replace with a real, approved client quote. */}
            <figure className="flex h-full flex-col rounded-3xl border border-slate-200 bg-mint-50 p-7 sm:p-10">
              <Quote
                aria-hidden
                className="size-10 fill-green-500/15 text-green-600 rtl:-scale-x-100"
              />
              <blockquote className="mt-6 flex-1 text-xl leading-relaxed text-forest-900 ltr:font-serif ltr:text-2xl ltr:italic sm:text-2xl ltr:sm:text-[1.7rem]">
                <p>{t(`items.${id}.quote`)}</p>
              </blockquote>
              <figcaption className="mt-8 flex items-center gap-4">
                <span
                  aria-hidden
                  className="grid size-12 place-items-center rounded-full bg-forest-900 font-bold text-green-400"
                >
                  {t(`items.${id}.name`).charAt(0)}
                </span>
                <span>
                  <span className="block font-semibold text-forest-900">
                    {t(`items.${id}.name`)}
                  </span>
                  <span className="block text-sm text-slate-600">{t(`items.${id}.company`)}</span>
                </span>
              </figcaption>
            </figure>
          </li>
        ))}
      </Carousel>
    </Section>
  )
}
