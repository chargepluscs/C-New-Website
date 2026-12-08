
import { RichText } from '@/components/rich-text'
import { SectionHeader } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import type { ContentBlock } from '@/payload-types'

/** Rich-text section in a readable column. */
export function ContentSection({ locale, block }: { locale: string; block: ContentBlock }) {
  return (
    <Section tone={block.tone ?? 'light'}>
      <div className="mx-auto max-w-3xl">
        {block.lead ? (
          <SectionHeader
            eyebrow={block.eyebrow}
            lead={block.lead}
            accent={block.accent}
            lede={block.lede}
            className="mb-10 sm:mb-12"
          />
        ) : null}
        <RichText data={block.body} locale={locale} />
      </div>
    </Section>
  )
}
