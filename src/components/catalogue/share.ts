import type { CatalogueEntry, CatalogueLabels } from './types'

/**
 * "Ask on WhatsApp" and "Copy specs" text for a catalogue card: the model, its specs and the
 * price, exactly as the card shows them. Built in the browser from the card's data, so the page
 * doesn't carry every product's specs three times (cards, copy text, URL-encoded WhatsApp link).
 */
export function specText(e: CatalogueEntry, labels: CatalogueLabels, fmt: Intl.NumberFormat) {
  return [
    `*${e.title}*`,
    ...[...e.card, ...e.more].map((s) => `${s.label}: ${s.value}${s.detail ? ` (${s.detail})` : ''}`),
    ...(e.bestFor ? [`${labels.bestFor}: ${e.bestFor}`] : []),
    `${labels.price}: ${e.price !== null ? `${fmt.format(e.price)} ${labels.currency}` : labels.askPrice}`,
  ].join('\n')
}

export const copyText = (e: CatalogueEntry, labels: CatalogueLabels, fmt: Intl.NumberFormat) =>
  `${specText(e, labels, fmt)}\n${e.url}`

/** wa.me link with the product intro line and its specs (same message as whatsappHref()). */
export function waHref(e: CatalogueEntry, labels: CatalogueLabels, fmt: Intl.NumberFormat) {
  const intro = labels.waProductMessage.replace('{product}', e.title).replace('{url}', e.url)
  const text = `${intro}\n\n${specText(e, labels, fmt)}`.replace(/[⁦-⁩]/g, '')
  return `${labels.waBase}?text=${encodeURIComponent(text)}`
}
