import { getTranslations } from 'next-intl/server'

import { localizedHref } from '@/lib/routes'
import { getSettings } from '@/lib/settings'

import { AssistantChat, type AssistantLabels, type SuggestionSet } from './assistant-chat'

const SETS: SuggestionSet[] = ['default', 'plans', 'products', 'product', 'services', 'dprs']

/**
 * The AI assistant's chat button and panel, shown only while SiteSettings → AI assistant is on.
 * Labels are resolved here on the server (no NextIntlClientProvider on the site).
 */
export async function Assistant({ locale }: { locale: string }) {
  const settings = await getSettings(locale)
  if (!settings.assistantEnabled) return null
  const t = await getTranslations({ locale, namespace: 'Assistant' })
  const labels: AssistantLabels = {
    open: t('open'),
    launcher: t('launcher'),
    close: t('close'),
    newChat: t('newChat'),
    title: t('title'),
    subtitle: t('subtitle'),
    greeting: t('greeting'),
    suggestions: Object.fromEntries(SETS.map((k) => [k, t.raw(`suggestions.${k}`) as string[]])) as Record<
      SuggestionSet,
      string[]
    >,
    placeholder: t('placeholder'),
    send: t('send'),
    searching: t('searching'),
    thinking: t('thinking'),
    tools: { plans: t('tools.plans'), company: t('tools.company'), lead: t('tools.lead') },
    whatsapp: t('whatsapp'),
    whatsappMessage: t('whatsappMessage'),
    handoffTitle: t('handoffTitle'),
    assessment: t('assessment'),
    client: t('client'),
    privacy: t('privacy'),
    errors: {
      off: t('errors.off'),
      invalid: t('errors.invalid'),
      'rate-limited': t('errors.rateLimited'),
      turnstile: t('errors.turnstile'),
      limit: t('errors.limit'),
      server: t('errors.server'),
      network: t('errors.network'),
    },
  }
  return (
    <AssistantChat
      locale={locale}
      labels={labels}
      whatsappNumber={settings.whatsappNumber}
      clientPortalUrl={localizedHref(locale, settings.clientPortalUrl)}
    />
  )
}
