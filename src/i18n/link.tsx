'use client'

import NextLink from 'next/link'
import { useParams, usePathname as useNextPathname } from 'next/navigation'
import { type ComponentProps, forwardRef } from 'react'

import { type Locale, routing } from './routing'

/*
 * Locale-aware navigation that reads the locale from the URL (Next's own `useParams`) instead
 * of next-intl's React context.
 *
 * Why: in `next dev`, editing a file re-creates the edited route's copy of `use-intl` while the
 * layout keeps its `NextIntlClientProvider` from the old copy. Every next-intl `Link` then
 * calls `useLocale()` against the wrong context and the page fails with "No intl context
 * found" until the server restarts. Next's router hooks live in the framework runtime, which
 * isn't reloaded, so these helpers keep working. Production builds never had the problem.
 *
 * Routing is `localePrefix: 'always'` with no localized pathnames, so a locale is a plain
 * `/{locale}` prefix.
 */

const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && (routing.locales as readonly string[]).includes(value)

/** The current locale, from the `[locale]` route segment. */
export function useLocale(): Locale {
  const params = useParams<{ locale?: string }>()
  return isLocale(params?.locale) ? params.locale : routing.defaultLocale
}

/** Prefixes an internal path ("/plans", "/#faq", "/?q=1") with a locale. */
export function localizeHref(href: string, locale: string): string {
  if (!href.startsWith('/') || href.startsWith('//')) return href // external, mailto:, #hash
  if (href === '/') return `/${locale}`
  if (href.startsWith('/#') || href.startsWith('/?')) return `/${locale}${href.slice(1)}`
  return `/${locale}${href}`
}

/** Current path without the locale prefix ("/en/plans" → "/plans"). */
export function usePathname(): string {
  const pathname = useNextPathname() ?? '/'
  const [, first, ...rest] = pathname.split('/')
  return isLocale(first) ? `/${rest.join('/')}` : pathname
}

const LOCALE_COOKIE = 'NEXT_LOCALE'

type LinkProps = Omit<ComponentProps<typeof NextLink>, 'href'> & {
  /** Path without the locale, e.g. "/plans"; external URLs pass through unchanged. */
  href: string
  /** Link to this locale instead of the current one (the language switcher). */
  locale?: Locale
}

/** Drop-in for next-intl's `Link` (string hrefs only). */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { href, locale, onClick, ...props },
  ref,
) {
  const current = useLocale()
  const target = locale ?? current
  return (
    <NextLink
      ref={ref}
      href={localizeHref(href, target)}
      onClick={(event) => {
        // Keep the middleware's locale cookie in step when switching language, as next-intl
        // does (the router cache may skip the request that would otherwise update it).
        if (target !== current) {
          document.cookie = `${LOCALE_COOKIE}=${target};path=/;SameSite=lax`
        }
        onClick?.(event)
      }}
      {...props}
    />
  )
})
