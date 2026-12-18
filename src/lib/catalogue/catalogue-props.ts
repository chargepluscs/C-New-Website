import { getTranslations } from 'next-intl/server'

import type { CatalogueLabels } from '@/components/catalogue/types'
import { absoluteUrl } from '@/lib/site'
import type { Product, ProductCategory } from '@/payload-types'

import { catalogueEntries } from './entries'
import { buildCatalogue } from './filters'

/**
 * Everything the catalogue needs for a list of products: the cards' data, the filters, sort
 * options and labels. Used by /products and the category pages.
 */
export async function catalogueProps({
  locale,
  products,
  categories,
  wa,
}: {
  locale: string
  products: Product[]
  categories: ProductCategory[]
  wa: (message?: string) => string
}) {
  const t = await getTranslations({ locale, namespace: 'ProductsPage' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const conditions = { new: t('conditionNew'), used: t('conditionUsed'), refurbished: t('conditionRefurbished') }
  const catalogue = buildCatalogue(
    products,
    categories,
    {
      yes: t('yes'),
      no: t('no'),
      category: t('filterCategory'),
      brand: t('filterBrand'),
      stock: t('filterStock'),
      inStock: t('inStockOnly'),
      condition: t('condition'),
      conditions,
      sort: t('sortLabel'),
      sortFeatured: t('sortFeatured'),
      sortNewest: t('sortNewest'),
      sortPriceAsc: t('sortPriceAsc'),
      sortPriceDesc: t('sortPriceDesc'),
      sortName: t('sortName'),
    },
    locale,
  )
  const entries = catalogueEntries(catalogue.products, categories, {
    locale,
    labels: { yes: t('yes'), no: t('no') },
    absolute: absoluteUrl,
  })
  const labels: CatalogueLabels = {
    currency: t('currency'),
    askPrice: t('askPrice'),
    outOfStock: t('outOfStock'),
    condition: t('condition'),
    conditions,
    fullSpecs: t('fullSpecs'),
    bestFor: t('bestFor'),
    price: t('price'),
    compare: t('compare'),
    compareAdded: t('compareAdded'),
    compareFull: t('compareFull'),
    compareTray: t('compareTray'),
    comparePickMore: t('comparePickMore'),
    compareShow: t('compareShow'),
    compareHide: t('compareHide'),
    compareClear: t('compareClear'),
    compareRemove: t('compareRemove'),
    askWhatsapp: t('askOnWhatsapp'),
    copy: t('copySpecs'),
    copied: t('copied'),
    copyFailed: t('copyFailed'),
    opensWhatsapp: t('opensWhatsapp'),
    shown: t.raw('shownCount') as string,
    showMore: t.raw('showMore') as string,
    waBase: wa(),
    // Filled in per product in the browser (src/components/catalogue/share.ts).
    waProductMessage: tc.raw('whatsapp.productMessage') as string,
    search: t('searchLabel'),
    searchPlaceholder: t('searchPlaceholder'),
    sort: t('sortLabel'),
    all: t('all'),
    reset: tc('filters.reset'),
    empty: tc('filters.empty'),
    filtersLabel: tc('filters.label'),
    filtersTitle: t('filtersTitle'),
    showFilters: t('showFilters'),
    hideFilters: t('hideFilters'),
    removeFilter: t('removeFilter'),
    stats: { products: t('statProducts'), range: t('statRange') },
    note: t('stockNote'),
  }
  return { entries, items: catalogue.items, facets: catalogue.facets, sort: catalogue.sort, labels, locale }
}
