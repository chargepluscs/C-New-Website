import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import {
  type JSXConvertersFunction,
  LinkJSXConverter,
  RichText as LexicalRichText,
} from '@payloadcms/richtext-lexical/react'

import { cn } from '@/lib/utils'

const collectionPath: Record<string, string> = {
  pages: '',
  services: '/services',
  'case-studies': '/case-studies',
  products: '/products',
  posts: '/insights',
}

/** Internal CMS links resolve to the document's page (the locale prefix is added by the caller). */
const converters =
  (locale: string): JSXConvertersFunction =>
  ({ defaultConverters }) => ({
    ...defaultConverters,
    ...LinkJSXConverter({
      internalDocToHref: ({ linkNode }) => {
        const doc = linkNode.fields.doc
        const value = doc?.value
        const slug = value && typeof value === 'object' ? (value as { slug?: string }).slug : ''
        if (doc?.relationTo === 'industries') return `/${locale}/case-studies?industry=${slug ?? ''}`
        const prefix = collectionPath[doc?.relationTo ?? ''] ?? ''
        return slug === 'home' ? `/${locale}` : `/${locale}${prefix}/${slug ?? ''}`
      },
    }),
  })

export function RichText({
  data,
  locale,
  className,
}: {
  data: SerializedEditorState | null | undefined
  locale: string
  className?: string
}) {
  if (!data?.root?.children?.length) return null
  return (
    <LexicalRichText
      data={data}
      converters={converters(locale)}
      disableContainer={false}
      className={cn('prose-cp', className)}
    />
  )
}
