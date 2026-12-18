import type { SpecLine } from '@/lib/catalogue/specs'

import type { Condition } from './condition-badge'

export type { Condition }

/** One product as the catalogue shows it: plain data, built on the server, rendered on the client. */
export type CatalogueEntry = {
  key: string
  href: string
  title: string
  subtitle: string
  category: string
  condition: Condition
  price: number | null
  inStock: boolean
  image: string | null
  card: SpecLine[]
  more: SpecLine[]
  bestFor: string | null
  /** Absolute product URL, for the WhatsApp message and "Copy specs" (see ./share.ts). */
  url: string
}

/** A filter option; `parent` nests it under another option of the same filter. */
export type FacetOption = { value: string; label: string; parent?: string }
/** One filter in the sidebar; `name` is its key in the URL. */
export type Facet = { name: string; label: string; options: FacetOption[] }

export type CatalogueLabels = {
  currency: string
  askPrice: string
  outOfStock: string
  condition: string
  conditions: Record<Condition, string>
  fullSpecs: string
  bestFor: string
  price: string
  compare: string
  compareAdded: string
  compareFull: string
  compareTray: string
  comparePickMore: string
  compareShow: string
  compareHide: string
  compareClear: string
  compareRemove: string
  askWhatsapp: string
  copy: string
  copied: string
  copyFailed: string
  opensWhatsapp: string
  shown: string
  /** wa.me link to the sales number, without a message. */
  waBase: string
  /** WhatsApp intro line, with {product} and {url}. */
  waProductMessage: string
  /** "Show {count} more" */
  showMore: string
  search: string
  searchPlaceholder: string
  sort: string
  all: string
  reset: string
  empty: string
  filtersLabel: string
  filtersTitle: string
  showFilters: string
  hideFilters: string
  removeFilter: string
  stats: { products: string; range: string }
  note: string
}
