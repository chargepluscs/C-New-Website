import { Package } from 'lucide-react'
import Image from 'next/image'

import { ConditionBadge, type Condition } from '@/components/catalogue/condition-badge'
import { Link } from '@/i18n/navigation'
import { mediaUrl, rel } from '@/lib/cms'
import { routes } from '@/lib/routes'
import type { Brand, Product, ProductCategory } from '@/payload-types'

export { ConditionBadge }

export const formatEgp = (locale: string, n: number) =>
  new Intl.NumberFormat(`${locale}-u-nu-latn`).format(n)

export function ProductCard({
  product,
  locale,
  labels,
}: {
  product: Product
  locale: string
  labels: { askPrice: string; currency: string; outOfStock: string; conditions?: Record<Condition, string> }
}) {
  const category = rel<ProductCategory>(product.category)
  const brand = rel<Brand>(product.brand)?.name
  const image = mediaUrl(product.images?.[0], 'card')
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-soft transition hover:-translate-y-1 hover:border-green-500/40 hover:shadow-lg">
      <div className="relative grid aspect-[4/3] place-items-center bg-mint-50">
        {image ? (
          <Image
            src={image}
            alt=""
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            className="object-contain p-6 transition duration-500 group-hover:scale-105"
          />
        ) : (
          <Package aria-hidden strokeWidth={1.2} className="size-16 text-green-600/60" />
        )}
        {product.inStock === false ? (
          <span className="absolute start-4 top-4 rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-soft">
            {labels.outOfStock}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <p className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wide text-green-700 uppercase rtl:tracking-normal">
          <span>
            {category?.title}
            {brand && !product.title.startsWith(brand) ? <span className="text-slate-500"> · {brand}</span> : null}
          </span>
          {labels.conditions && product.condition && product.condition !== 'new' ? (
            <ConditionBadge condition={product.condition} label={labels.conditions[product.condition]} />
          ) : null}
        </p>
        <h3 className="mt-2 text-lg leading-snug font-bold text-forest-900">
          <Link
            href={routes.product(product.slug)}
            className="after:absolute after:inset-0 after:content-['']"
          >
            {product.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-600">{product.summary}</p>
        <p className="mt-4 font-semibold text-forest-900">
          {product.priceEgp ? (
            <bdi>
              {labels.currency} {formatEgp(locale, product.priceEgp)}
            </bdi>
          ) : (
            labels.askPrice
          )}
        </p>
      </div>
    </article>
  )
}
