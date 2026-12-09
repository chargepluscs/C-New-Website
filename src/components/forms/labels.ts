import { getTranslations } from 'next-intl/server'

import type { ErrorKey } from '@/lib/forms/fields'
import type { FormError } from '@/lib/forms/types'

import type { KitLabels } from './form-kit'

const errorKeys: ErrorKey[] = ['required', 'email', 'phone', 'tooShort', 'tooLong', 'choice']
const formErrorKeys: FormError[] = ['invalid', 'too-fast', 'rate-limited', 'turnstile', 'server']

/** Shared form-kit strings for one locale (server side, so no message catalogue ships). */
export async function getKitLabels(locale: string) {
  const t = await getTranslations({ locale, namespace: 'Forms' })
  const labels: KitLabels = {
    send: t('send'),
    sending: t('sending'),
    optional: t('optional'),
    honeypot: t('honeypot'),
    whatsapp: t('whatsapp'),
    thanksTitle: t('thanksTitle'),
    thanksText: t('thanksText'),
    errors: Object.fromEntries(errorKeys.map((k) => [k, t(`errors.${k}`)])) as KitLabels['errors'],
    formErrors: Object.fromEntries(formErrorKeys.map((k) => [k, t(`formErrors.${k}`)])) as KitLabels['formErrors'],
  }
  const phone = {
    countryLabel: t('phoneCountry'),
    countries: { EG: t('countries.EG'), SA: t('countries.SA'), AE: t('countries.AE') },
  }
  return { labels, phone }
}
