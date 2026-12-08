import { ArrowUpRight } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'

import { Link } from '@/i18n/navigation'
import { isExternal } from '@/lib/routes'

/**
 * Link for CMS-entered hrefs: internal paths go through the locale-aware Link, full URLs open
 * in a new tab with an arrow and a screen-reader note.
 */
export function SmartLink({
  href,
  children,
  externalLabel,
  className,
  ...props
}: Omit<ComponentProps<'a'>, 'href'> & {
  href: string
  children: ReactNode
  /** Screen-reader text for external links, e.g. "opens in a new tab". */
  externalLabel?: string
}) {
  if (isExternal(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className} {...props}>
        {children}
        <ArrowUpRight aria-hidden className="ms-1 inline size-3.5 rtl:-scale-x-100" />
        {externalLabel ? <span className="sr-only"> ({externalLabel})</span> : null}
      </a>
    )
  }
  return (
    <Link href={href} className={className} {...props}>
      {children}
    </Link>
  )
}
