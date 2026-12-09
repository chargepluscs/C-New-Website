import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { PageHero } from '@/components/blocks/page-hero'
import { WhatsAppButton } from '@/components/blocks/whatsapp-button'
import { ProductCard } from '@/components/cards/product-card'
import { FinalCta } from '@/components/home/final-cta'
import { Section } from '@/components/ui/section'
import { Link } from '@/i18n/navigation'
import { getProductCategories, getProductCategory, getProducts, rel } from '@/lib/cms'
import { pageMetadata } from '@/lib/metadata'
import { notFoundOrRedirect } from '@/lib/not-found'
import { routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'
import type { ProductCategory } from '@/payload-types'

type Props = { params: Promise<{ locale: string; slug: string }> }

export function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params
  const category = await getProductCategory(slug, locale)
  if (!category) return {}
  const t = await getTranslations({ locale, namespace: 'ProductsPage' })
  return pageMetadata({
    locale,
    path: routes.productCategory(slug),
    title: `${category.title} | ${t('title')}`,
    description: category.description || t('lede'),
    image: category.coverImage,
    noindex: Boolean(category.isPlaceholder),
  })
}

/** /products/category/[slug]: a category's products, its subcategories' included (§8.1 E). */
export default async function ProductCategoryPage({ params }: Props) {
  const { locale, slug } = await params
  setRequestLocale(locale)
  // Hidden categories (and subcategories of hidden ones) are not readable by the public.
  const category = await getProductCategory(slug, locale)
  if (!category) return notFoundOrRedirect(`/${locale}${routes.productCategory(slug)}`)

  const t = await getTranslations({ locale, namespace: 'ProductsPage' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const [settings, products, categories] = await Promise.all([
    getSettings(locale),
    getProducts(locale),
    getProductCategories(locale),
  ])
  const parent = rel<ProductCategory>(category.parent)
  const children = categories.filter((c) => rel<ProductCategory>(c.parent)?.id === category.id || c.parent === category.id)
  const ids = new Set([category.id, ...children.map((c) => c.id)])
  const list = products.filter((p) => {
    const id = rel<ProductCategory>(p.category)?.id ?? p.category
    return typeof id === 'number' && ids.has(id)
  })
  const labels = { askPrice: t('askPrice'), currency: t('currency'), outOfStock: t('outOfStock') }

  return (
    <>
      <PageHero
        crumbs={[
          { label: tc('home'), href: '/' },
          { label: t('title'), href: routes.products },
          ...(parent ? [{ label: parent.title, href: routes.productCategory(parent.slug) }] : []),
          { label: category.title },
        ]}
        crumbsLabel={tc('breadcrumbs')}
        eyebrow={parent?.title ?? t('eyebrow')}
        lead={category.title}
        lede={category.description || t('categoryCount', { count: list.length })}
        actions={
          <WhatsAppButton
            href={settings.wa(tc('whatsapp.productsMessage'))}
            label={t('askWhatsapp')}
          />
        }
      />
      <Section tone="light">
        {children.length ? (
          <nav aria-label={t('subcategories')} className="mb-10">
            <ul className="flex flex-wrap gap-2">
              {children.map((c) => (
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
        ) : null}
        <h2 className="sr-only">{t('listTitle')}</h2>
        {list.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((p) => (
              <ProductCard key={p.id} product={p} locale={locale} labels={labels} />
            ))}
          </div>
        ) : (
          <p className="text-slate-600">{t('categoryEmpty')}</p>
        )}
      </Section>
      <FinalCta locale={locale} whatsappMessage={tc('whatsapp.productsMessage')} />
    </>
  )
}
