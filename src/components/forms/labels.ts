import { getTranslations } from 'next-intl/server'

import { GOVERNORATES, type Governorate } from '@/lib/forms/egypt'
import type { ErrorKey } from '@/lib/forms/fields'
import type { FormError } from '@/lib/forms/types'

import type { CodeLabels } from './code-step'
import type { KitLabels } from './form-kit'

const errorKeys: ErrorKey[] = ['required', 'email', 'phone', 'tooShort', 'tooLong', 'choice']
const formErrorKeys: FormError[] = [
  'invalid',
  'too-fast',
  'rate-limited',
  'turnstile',
  'server',
  'wrong-code',
  'code-expired',
  'code-cancelled',
  'too-soon',
]
const codeKeys: (keyof CodeLabels)[] = [
  'title',
  'text',
  'label',
  'incomplete',
  'verify',
  'verifying',
  'changeEmail',
  'resend',
  'resendIn',
  'resent',
  'wrong',
  'expired',
  'tooSoon',
  'rateLimited',
  'server',
]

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
    // Raw strings: {email}, {seconds} and {tries} are filled in by the browser.
    code: Object.fromEntries(codeKeys.map((k) => [k, t.raw(`code.${k}`) as string])) as CodeLabels,
  }
  /** Phone field hint: Egyptian numbers by default, +code for abroad. */
  const phone = { hint: t('phoneHint') }
  return { labels, phone }
}

/** Governorate/city names for selects, plus the "choose" placeholder. */
export async function governorateLabels(locale: string) {
  const t = await getTranslations({ locale, namespace: 'Forms.governorates' })
  return {
    ...(Object.fromEntries(GOVERNORATES.map((g) => [g, t(g)])) as Record<Governorate, string>),
    choose: t('choose'),
  }
}
