import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { PageHero } from '@/components/blocks/page-hero'
import { WhatsAppButton } from '@/components/blocks/whatsapp-button'
import { ProductCard } from '@/components/cards/product-card'
import { FilterableGrid } from '@/components/filter/filterable-grid'
import { FinalCta } from '@/components/home/final-cta'
import { Section } from '@/components/ui/section'
import { Link } from '@/i18n/navigation'
import { getProductCategories, getProducts, rel } from '@/lib/cms'
import { pageMetadata } from '@/lib/metadata'
import { routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'
import type { Brand, ProductCategory } from '@/payload-types'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'ProductsPage' })
  return pageMetadata({ locale, path: routes.products, title: t('title'), description: t('lede') })
}

export default async function ProductsPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'ProductsPage' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const [settings, products, categories] = await Promise.all([
    getSettings(locale),
    getProducts(locale),
    getProductCategories(locale),
  ])
  const mainCategories = categories.filter((c) => !c.parent)
  const labels = { askPrice: t('askPrice'), currency: t('currency'), outOfStock: t('outOfStock') }

  return (
    <>
      <PageHero
        crumbs={[{ label: tc('home'), href: '/' }, { label: t('title') }]}
        crumbsLabel={tc('breadcrumbs')}
        eyebrow={t('eyebrow')}
        lead={t('lead')}
        accent={t('accent')}
        lede={t('lede')}
        actions={
          <WhatsAppButton
            href={settings.wa(tc('whatsapp.productsMessage'))}
            label={t('askWhatsapp')}
          />
        }
      />
      <Section tone="light">
        <nav aria-label={t('categoriesLabel')} className="mb-10">
          <ul className="flex flex-wrap gap-2">
            {mainCategories.map((c) => (
              <li key={c.id}>
                <Link
                  href={routes.productCategory(c.slug)}
                  className="inline-flex rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-forest-900 transition hover:border-green-500/50 hover:text-green-700"
                >
                  {c.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <h2 className="sr-only">{t('listTitle')}</h2>
        <FilterableGrid
          gridClassName="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          search={{ label: t('searchLabel'), placeholder: t('searchPlaceholder') }}
          labels={{
            results: tc.raw('filters.results') as string,
            empty: tc('filters.empty'),
            reset: tc('filters.reset'),
            filtersLabel: tc('filters.label'),
          }}
          filters={[
            {
              name: 'category',
              label: t('filterCategory'),
              allLabel: t('allCategories'),
              options: mainCategories.map((c) => ({ value: c.slug, label: c.title })),
            },
          ]}
          items={products.map((p) => {
            const category = rel<ProductCategory>(p.category)
            const parent = categories.find((c) => c.id === category?.parent)
            return {
              key: String(p.id),
              // A subcategory's products also match their main category.
              tags: { category: [category?.slug ?? '', parent?.slug ?? ''].filter(Boolean) },
              text: [p.title, rel<Brand>(p.brand)?.name, p.sku, category?.title, p.summary]
                .filter(Boolean)
                .join(' ')
                .toLowerCase(),
            }
          })}
        >
          {products.map((p) => (
            <ProductCard key={p.id} product={p} locale={locale} labels={labels} />
          ))}
        </FilterableGrid>
      </Section>
      <FinalCta locale={locale} whatsappMessage={tc('whatsapp.productsMessage')} />
    </>
  )
}
