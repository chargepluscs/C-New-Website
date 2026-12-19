import { Check, Package } from 'lucide-react'
import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { Gallery } from '@/components/blocks/gallery'
import { AskAssistant } from '@/components/assistant/ask-assistant'
import { WhatsAppButton } from '@/components/blocks/whatsapp-button'
import { ConditionBadge, formatEgp, ProductCard } from '@/components/cards/product-card'
import { FinalCta } from '@/components/home/final-cta'
import { RichText } from '@/components/rich-text'
import { Container } from '@/components/ui/container'
import { Section } from '@/components/ui/section'
import { Link } from '@/i18n/navigation'
import { effectiveTemplate, splitSpecs } from '@/lib/catalogue/specs'
import { getProduct, getProducts, mediaUrl, rel } from '@/lib/cms'
import { pageMetadata } from '@/lib/metadata'
import { notFoundOrRedirect } from '@/lib/not-found'
import { routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'
import { absoluteUrl } from '@/lib/site'
import type { Brand, Media, ProductCategory } from '@/payload-types'

type Props = { params: Promise<{ locale: string; slug: string }> }

export function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params
  const product = await getProduct(slug, locale)
  if (!product) return {}
  return pageMetadata({
    locale,
    path: routes.product(slug),
    title: product.title,
    description: product.summary,
    meta: product.meta,
    image: product.images?.[0],
    noindex: Boolean(product.isPlaceholder),
  })
}

export default async function ProductPage({ params }: Props) {
  const { locale, slug } = await params
  setRequestLocale(locale)
  const product = await getProduct(slug, locale)
  if (!product) return notFoundOrRedirect(`/${locale}${routes.product(slug)}`)

  const t = await getTranslations({ locale, namespace: 'ProductsPage' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const ta = await getTranslations({ locale, namespace: 'Assistant.ask' })
  const [settings, all] = await Promise.all([getSettings(locale), getProducts(locale)])
  const category = rel<ProductCategory>(product.category)
  const brand = rel<Brand>(product.brand)?.name
  const url = absoluteUrl(`/${locale}${routes.product(slug)}`)
  const message = tc('whatsapp.productMessage', { product: product.title, url })
  const images = (product.images ?? [])
    .map((m) => rel<Media>(m))
    .filter((m): m is Media => Boolean(m && mediaUrl(m)))
    .map((m) => ({ src: mediaUrl(m, 'card')!, thumb: mediaUrl(m, 'thumbnail')!, alt: m.alt }))
  const related = all
    .filter((p) => p.id !== product.id && rel<ProductCategory>(p.category)?.id === category?.id)
    .slice(0, 4)
  // Template specs show the category's current label, unit and choice names.
  const template = effectiveTemplate(category)
  const specs = splitSpecs(product.specs, template, { yes: t('yes'), no: t('no') }).all
  const conditions = { new: t('conditionNew'), used: t('conditionUsed'), refurbished: t('conditionRefurbished') }
  const condition = product.condition ?? 'new'
  const labels = { askPrice: t('askPrice'), currency: t('currency'), outOfStock: t('outOfStock'), conditions }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.summary,
    brand: brand ? { '@type': 'Brand', name: brand } : undefined,
    sku: product.sku || undefined,
    image: images.map((i) => absoluteUrl(i.src)),
    offers: product.priceEgp
      ? {
          '@type': 'Offer',
          priceCurrency: 'EGP',
          price: product.priceEgp,
          availability: `https://schema.org/${product.inStock === false ? 'OutOfStock' : 'InStock'}`,
          url,
        }
      : undefined,
  }

  return (
    <>
      {/* Light product header under the floating navigation. */}
      <div className="bg-forest-950 pt-28 sm:pt-32" />
      <section className="on-light bg-white pt-10 pb-16 sm:pt-14 sm:pb-24">
        <Container>
          <nav aria-label={tc('breadcrumbs')} className="mb-8">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-slate-500">
              <li>
                <Link href="/" className="hover:text-green-700">
                  {tc('home')}
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li>
                <Link href={routes.products} className="hover:text-green-700">
                  {t('title')}
                </Link>
              </li>
              {category ? (
                <>
                  <li aria-hidden>/</li>
                  <li>
                    <Link href={routes.productCategory(category.slug)} className="hover:text-green-700">
                      {category.title}
                    </Link>
                  </li>
                </>
              ) : null}
              <li aria-hidden>/</li>
              <li aria-current="page" className="text-forest-900">
                {product.title}
              </li>
            </ol>
          </nav>
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
            {images.length ? (
              <Gallery images={images} alt={product.title} thumbLabel={t('image')} />
            ) : (
              <div className="grid aspect-square place-items-center rounded-3xl border border-slate-200 bg-mint-50">
                <Package aria-hidden strokeWidth={1} className="size-32 text-green-600/50" />
              </div>
            )}
            <div>
              <p className="flex flex-wrap items-center gap-2 text-sm font-semibold tracking-wide text-green-700 uppercase rtl:tracking-normal">
                <span>
                  {category?.title}
                  {brand && !product.title.startsWith(brand) ? <span className="text-slate-500"> · {brand}</span> : null}
                </span>
                <ConditionBadge condition={condition} label={conditions[condition]} />
              </p>
              <h1 className="mt-3 text-3xl leading-tight font-extrabold tracking-tight text-forest-900 sm:text-5xl rtl:font-bold rtl:tracking-normal">
                {product.title}
              </h1>
              {product.sku ? (
                <p className="mt-2 text-sm text-slate-500">
                  {t('model')}: <span dir="ltr">{product.sku}</span>
                </p>
              ) : null}
              <p className="mt-6 text-lg text-slate-700">{product.summary}</p>
              {product.bestFor ? (
                <p className="mt-4 text-slate-700">
                  <span className="font-semibold text-forest-900">{t('bestFor')}:</span> {product.bestFor}
                </p>
              ) : null}
              <div className="mt-8 rounded-3xl border border-slate-200 bg-mint-50 p-6 sm:p-7">
                <p className="text-2xl font-bold text-forest-900">
                  {product.priceEgp ? (
                    <bdi>
                      {t('currency')} {formatEgp(locale, product.priceEgp)}
                    </bdi>
                  ) : (
                    t('askPrice')
                  )}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
                  {product.inStock === false ? (
                    t('outOfStock')
                  ) : (
                    <>
                      <Check aria-hidden className="size-4 text-green-600" />
                      {t('inStock')}
                    </>
                  )}
                </p>
                <WhatsAppButton
                  href={settings.wa(message)}
                  label={t('buyWhatsapp')}
                  className="mt-6 w-full"
                />
                <p className="mt-3 text-center text-xs text-slate-500">{t('buyNote')}</p>
                <div className="mt-4 flex justify-center">
                  <AskAssistant
                    locale={locale}
                    source="product"
                    label={ta('product')}
                    question={ta('productQuestion', { product: product.title })}
                  />
                </div>
              </div>
              {specs.length ? (
                <div className="mt-10">
                  <h2 className="text-xl font-bold text-forest-900">{t('specs')}</h2>
                  <dl className="mt-4 divide-y divide-slate-100 border-y border-slate-100">
                    {specs.map((s, i) => (
                      <div key={i} className="grid grid-cols-5 gap-4 py-3 text-sm">
                        <dt className="col-span-2 text-slate-500">{s.label}</dt>
                        <dd className="col-span-3 font-medium text-forest-900">
                          <bdi>{s.value}</bdi>
                          {s.detail ? (
                            <span className="mt-0.5 block font-normal text-slate-500">
                              <bdi>{s.detail}</bdi>
                            </span>
                          ) : null}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ) : null}
            </div>
          </div>
          {product.description ? (
            <div className="mt-16 max-w-3xl">
              <h2 className="mb-5 text-2xl font-bold text-forest-900">{t('description')}</h2>
              <RichText data={product.description} locale={locale} />
            </div>
          ) : null}
        </Container>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
      </section>

      {related.length ? (
        <Section tone="mint" aria-labelledby="related-products">
          <h2
            id="related-products"
            className="mb-8 text-3xl font-extrabold tracking-tight text-forest-900 uppercase rtl:font-bold rtl:tracking-normal"
          >
            {t('related')}
          </h2>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} locale={locale} labels={labels} />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      <FinalCta locale={locale} whatsappMessage={message} />
    </>
  )
}
