/** Window event that opens the assistant panel, optionally sending a question straight away. */
export const ASK_EVENT = 'cp-assistant:ask'

export type AskDetail = { question?: string; source?: string }

export function askAssistant(detail: AskDetail = {}) {
  window.dispatchEvent(new CustomEvent<AskDetail>(ASK_EVENT, { detail }))
}
