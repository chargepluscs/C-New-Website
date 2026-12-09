import { headers } from 'next/headers'

import { clientIp, visitorCountry } from '@/lib/request-info'
import { absoluteUrl } from '@/lib/site'

import type { FormLocale } from './types'

/** Who is submitting: IP, Cloudflare country, locale and the page, from the current request. */
export async function requestContext(input: { locale?: string; path?: string }) {
  const h = await headers()
  const locale: FormLocale = input.locale === 'ar' ? 'ar' : 'en'
  const path =
    typeof input.path === 'string' && input.path.startsWith('/') && !input.path.startsWith('//')
      ? input.path.slice(0, 500)
      : `/${locale}`
  return {
    ip: clientIp(h),
    ipCountry: visitorCountry(h),
    locale,
    pageUrl: absoluteUrl(path),
  }
}
