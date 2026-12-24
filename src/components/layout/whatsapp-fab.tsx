import { getTranslations } from 'next-intl/server'

import { WhatsAppIcon } from '@/components/icons/social'
import { getSettings } from '@/lib/settings'

/**
 * Floating WhatsApp button, bottom-end (right in EN, left in AR).
 * The AI assistant's "Ask Charge+" button (src/components/assistant) is stacked just above it.
 * Both rise by --cp-fab-lift when a bottom bar (the products compare tray) is showing,
 * and by --cp-consent-lift while the cookie banner spans the bottom of a phone screen.
 */
export async function WhatsAppFab({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'Common.whatsapp' })
  const settings = await getSettings(locale)
  return (
    <a
      href={settings.wa(t('defaultMessage'))}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t('fabLabel')}
      className="group fixed end-4 bottom-[calc(1rem+max(var(--cp-fab-lift,0px),var(--cp-consent-lift,0px)))] z-40 grid size-14 place-items-center rounded-full bg-whatsapp text-forest-950 shadow-[0_10px_30px_-8px_rgb(37_211_102/0.7)] transition hover:scale-105 focus-visible:outline-white sm:end-6 sm:bottom-[calc(1.5rem+max(var(--cp-fab-lift,0px),var(--cp-consent-lift,0px)))]"
    >
      <span
        aria-hidden
        className="absolute inset-0 animate-ping rounded-full bg-whatsapp/40 [animation-duration:2.5s] [animation-iteration-count:3]"
      />
      <WhatsAppIcon className="relative size-7" />
    </a>
  )
}
