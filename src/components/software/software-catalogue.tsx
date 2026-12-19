import { getTranslations } from 'next-intl/server'

import { DynamicIcon } from '@/components/icons/dynamic-icon'
import { IconBadge } from '@/components/ui/card'
import { getSoftwareCategories, getSoftwareItems } from '@/lib/cms'
import type { SoftwareCategory } from '@/payload-types'

import { SoftwareCard } from './software-card'

/**
 * Software grouped by category, in the categories' order, with a row of jump links on top.
 * Categories with no items are left out. Renders nothing when there is no software yet.
 */
export async function SoftwareCatalogue({ locale }: { locale: string }) {
  const [categories, items] = await Promise.all([getSoftwareCategories(locale), getSoftwareItems(locale)])
  const t = await getTranslations({ locale, namespace: 'SoftwarePage' })
  const idOf = (c: number | SoftwareCategory) => (typeof c === 'object' ? c.id : c)
  const groups = categories
    .map((category) => ({ category, items: items.filter((i) => idOf(i.category) === category.id) }))
    .filter((g) => g.items.length)
  if (!groups.length) return null
  const labels = { demo: t('demo'), details: t('details') }

  return (
    <div>
      {groups.length > 1 ? (
        <nav aria-label={t('categoriesLabel')} className="mb-12 flex flex-wrap gap-3">
          {groups.map(({ category, items }) => (
            <a
              key={category.id}
              href={`#software-${category.slug}`}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-forest-900 transition hover:border-green-600 hover:text-green-700"
            >
              {category.title}
              <span className="text-slate-400">{items.length}</span>
            </a>
          ))}
        </nav>
      ) : null}
      <div className="space-y-16">
        {groups.map(({ category, items }) => (
          <section
            key={category.id}
            id={`software-${category.slug}`}
            aria-labelledby={`software-${category.slug}-heading`}
            className="scroll-mt-28"
          >
            <div className="mb-6 flex items-start gap-4">
              {category.icon ? (
                <IconBadge className="size-12 shrink-0 [&_svg]:size-6">
                  <DynamicIcon name={category.icon} aria-hidden />
                </IconBadge>
              ) : null}
              <div>
                <h3
                  id={`software-${category.slug}-heading`}
                  className="text-2xl font-extrabold tracking-tight text-forest-900 rtl:font-bold rtl:tracking-normal"
                >
                  {category.title}
                </h3>
                {category.description ? <p className="mt-1 text-slate-600">{category.description}</p> : null}
              </div>
            </div>
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <li key={item.id}>
                  <SoftwareCard item={item} labels={labels} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
