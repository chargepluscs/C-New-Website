import { getSettings } from '@/lib/settings'

import { AskButton } from './ask-button'

/**
 * "Ask the assistant" button for server-rendered pages. Renders nothing while the assistant is
 * switched off in SiteSettings, so pages never show a button that opens nothing.
 */
export async function AskAssistant(props: {
  locale: string
  question: string
  label: string
  source: string
  tone?: 'light' | 'dark'
  className?: string
}) {
  const { locale, ...rest } = props
  const settings = await getSettings(locale)
  if (!settings.assistantEnabled) return null
  return <AskButton {...rest} />
}
