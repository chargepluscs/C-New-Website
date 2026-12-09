/**
 * Analytics events from the browser. Pushed to the GTM data layer (loaded after consent in
 * Phase 5) and dispatched as a `cp:analytics` DOM event for anything else listening.
 */
type EventParams = Record<string, string | number | boolean | undefined>

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[]
  }
}

export function track(event: string, params: EventParams = {}) {
  if (typeof window === 'undefined') return
  window.dataLayer = window.dataLayer ?? []
  window.dataLayer.push({ event, ...params })
  window.dispatchEvent(new CustomEvent('cp:analytics', { detail: { event, ...params } }))
}
