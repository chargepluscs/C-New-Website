'use client'

import { ChevronDown, Search, X } from 'lucide-react'
import { Children, type ReactNode, useEffect, useId, useMemo, useState } from 'react'

import { matchesSearch, normalizeSearch } from '@/lib/search/normalize'
import { cn } from '@/lib/utils'

export type FilterDef = {
  /** URL query key, e.g. "service". */
  name: string
  label: string
  allLabel: string
  /** `when`: the option is only offered while the `showWhen` filter has that value. */
  options: { value: string; label: string; when?: string }[]
  /** Only shown (and applied) while another filter has one of these values. */
  showWhen?: { name: string; values: string[] }
}

export type SortDef = {
  label: string
  /** The first option is the default order (the order the items are given in). */
  options: { value: string; label: string; dir?: 'asc' | 'desc' }[]
}

export type FilterItem = {
  key: string
  /** Values per filter name, e.g. { service: ['network', 'managed-it'] }. */
  tags: Record<string, string[]>
  /** Text the search box matches against (normalized here: Arabic spellings, digits, case). */
  text?: string
  /** Values per sort option; items without a value go last. */
  sort?: Record<string, string | number | null | undefined>
}

const shown = (f: FilterDef, values: Record<string, string>) =>
  !f.showWhen || f.showWhen.values.includes(values[f.showWhen.name] ?? '')

/** The options a filter offers given the other filters' values. */
const optionsOf = (f: FilterDef, values: Record<string, string>) =>
  f.options.filter((o) => o.when === undefined || (f.showWhen && o.when === values[f.showWhen.name]))

/**
 * Client-side filters, sorting and search over a server-rendered grid. Every card is in the HTML,
 * so without JavaScript the full list shows. The state is mirrored in the URL query
 * (?service=network&q=…&sort=…) so filtered views can be shared; the result count is announced
 * politely. Search is Arabic-aware (see src/lib/search/normalize.ts).
 */
export function FilterableGrid({
  items,
  children,
  filters,
  sort,
  search,
  labels,
  gridClassName,
}: {
  items: FilterItem[]
  children: ReactNode
  filters: FilterDef[]
  sort?: SortDef
  search?: { label: string; placeholder: string }
  labels: { results: string; empty: string; reset: string; filtersLabel: string }
  gridClassName?: string
}) {
  const id = useId()
  const nodes = Children.toArray(children)
  const [values, setValues] = useState<Record<string, string>>({})
  const [query, setQuery] = useState('')
  const [order, setOrder] = useState('')

  // Initial state from the URL (read after hydration, so the page itself stays static/cached).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const initial: Record<string, string> = {}
    for (const f of filters) {
      const v = params.get(f.name)
      if (v && f.options.some((o) => o.value === v)) initial[f.name] = v
    }
    const s = params.get('sort') ?? ''
    setValues(
      Object.fromEntries(
        Object.entries(initial).filter(([k, v]) => {
          const f = filters.find((x) => x.name === k)!
          return shown(f, initial) && optionsOf(f, initial).some((o) => o.value === v)
        }),
      ),
    )
    setQuery(params.get('q') ?? '')
    setOrder(sort?.options.some((o) => o.value === s) ? s : '')
  }, [filters, sort])

  const update = (nextValues: Record<string, string>, nextQuery: string, nextOrder = order) => {
    // A filter that is no longer shown (its parent filter changed) is cleared.
    const cleaned = Object.fromEntries(
      Object.entries(nextValues).filter(([k, v]) => {
        const f = filters.find((x) => x.name === k)
        return v && f && shown(f, nextValues) && optionsOf(f, nextValues).some((o) => o.value === v)
      }),
    )
    setValues(cleaned)
    setQuery(nextQuery)
    setOrder(nextOrder)
    const params = new URLSearchParams()
    for (const [k, v] of Object.entries(cleaned)) params.set(k, v)
    if (nextQuery.trim()) params.set('q', nextQuery.trim())
    if (nextOrder && nextOrder !== sort?.options[0]?.value) params.set('sort', nextOrder)
    const qs = params.toString()
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`)
  }

  const texts = useMemo(() => items.map((item) => normalizeSearch(item.text)), [items])

  const visible = useMemo(
    () =>
      items.map(
        (item, i) =>
          Object.entries(values).every(([k, v]) => !v || item.tags[k]?.includes(v)) &&
          matchesSearch(texts[i], query),
      ),
    [items, texts, values, query],
  )
  const count = visible.filter(Boolean).length
  const active = Object.values(values).some(Boolean) || query.trim() !== ''

  // Display order: indexes into items/nodes.
  const ordered = useMemo(() => {
    const idx = items.map((_, i) => i)
    const opt = sort?.options.find((o) => o.value === order)
    if (!opt || opt === sort?.options[0]) return idx
    const dir = opt.dir === 'desc' ? -1 : 1
    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })
    return idx.sort((a, b) => {
      const va = items[a].sort?.[opt.value]
      const vb = items[b].sort?.[opt.value]
      const ea = va === null || va === undefined || va === ''
      const eb = vb === null || vb === undefined || vb === ''
      if (ea || eb) return ea === eb ? a - b : ea ? 1 : -1
      const c =
        typeof va === 'number' && typeof vb === 'number' ? va - vb : collator.compare(String(va), String(vb))
      return c * dir || a - b
    })
  }, [items, order, sort])

  const control =
    'h-12 w-full rounded-full border border-slate-300 bg-white px-5 text-[0.95rem] text-forest-900 transition hover:border-green-600 focus-visible:border-green-600'
  const visibleFilters = filters.filter((f) => shown(f, values))
  const many = visibleFilters.length + (sort ? 1 : 0) > 2

  const select = (
    key: string,
    label: string,
    value: string,
    onChange: (v: string) => void,
    options: { value: string; label: string }[],
    allLabel?: string,
  ) => (
    <div key={key} className={many ? undefined : 'lg:w-64'}>
      <label htmlFor={`${id}-${key}`} className="mb-1.5 block text-sm font-semibold text-forest-900">
        {label}
      </label>
      <div className="relative">
        <select
          id={`${id}-${key}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(control, 'appearance-none pe-11')}
        >
          {allLabel !== undefined ? <option value="">{allLabel}</option> : null}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute end-4 top-3.5 size-5 text-forest-900"
        />
      </div>
    </div>
  )

  return (
    <div>
      <form
        role="search"
        aria-label={labels.filtersLabel}
        onSubmit={(e) => e.preventDefault()}
        className={cn(
          'mb-6 grid gap-3 sm:grid-cols-2',
          many ? 'lg:grid-cols-4 lg:items-end' : 'lg:flex lg:items-end',
        )}
      >
        {search ? (
          <div className={cn('relative', many ? 'sm:col-span-2' : 'lg:flex-1')}>
            <label htmlFor={`${id}-q`} className="mb-1.5 block text-sm font-semibold text-forest-900">
              {search.label}
            </label>
            <Search
              aria-hidden
              className="pointer-events-none absolute start-4 bottom-3.5 size-5 text-slate-400"
            />
            <input
              id={`${id}-q`}
              type="search"
              value={query}
              placeholder={search.placeholder}
              onChange={(e) => update(values, e.target.value)}
              className={cn(control, 'ps-11')}
            />
          </div>
        ) : null}
        {visibleFilters.map((f) =>
          select(
            f.name,
            f.label,
            values[f.name] ?? '',
            (v) => update({ ...values, [f.name]: v }, query),
            optionsOf(f, values),
            f.allLabel,
          ),
        )}
        {sort
          ? select('sort', sort.label, order || sort.options[0]?.value || '', (v) => update(values, query, v), sort.options)
          : null}
        {active ? (
          <button
            type="button"
            onClick={() => update({}, '')}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold text-green-700 hover:bg-mint-100 lg:justify-self-start"
          >
            <X aria-hidden className="size-4" />
            {labels.reset}
          </button>
        ) : null}
      </form>

      <p role="status" aria-live="polite" className="mb-6 text-sm text-slate-600">
        {labels.results.replace('{count}', String(count))}
      </p>

      <ul className={gridClassName}>
        {ordered.map((i) => (
          <li key={items[i]?.key ?? i} hidden={!visible[i]} className="h-full">
            {nodes[i]}
          </li>
        ))}
      </ul>
      {count === 0 ? (
        <p className="rounded-3xl border border-dashed border-slate-300 p-10 text-center text-slate-600">
          {labels.empty}
        </p>
      ) : null}
    </div>
  )
}
