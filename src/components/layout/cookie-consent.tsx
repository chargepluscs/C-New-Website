import { getTranslations } from 'next-intl/server'

import { CookieBanner } from './cookie-banner'

/** Cookie consent. Labels are resolved here on the server (no NextIntlClientProvider on the site). */
export async function CookieConsent({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'Cookies' })
  return (
    <CookieBanner
      labels={{
        title: t('title'),
        body: t('body'),
        privacy: t('privacy'),
        accept: t('accept'),
        reject: t('reject'),
        choose: t('choose'),
        save: t('save'),
        close: t('close'),
        alwaysOn: t('alwaysOn'),
        necessary: { title: t('necessary.title'), text: t('necessary.text') },
        analytics: { title: t('analytics.title'), text: t('analytics.text') },
        marketing: { title: t('marketing.title'), text: t('marketing.text') },
      }}
    />
  )
}
