'use client'

import { ChevronDown, Search, X } from 'lucide-react'
import { Children, type ReactNode, useEffect, useId, useMemo, useState } from 'react'

import { cn } from '@/lib/utils'

export type FilterDef = {
  /** URL query key, e.g. "service". */
  name: string
  label: string
  allLabel: string
  options: { value: string; label: string }[]
}

export type FilterItem = {
  key: string
  /** Values per filter name, e.g. { service: ['network', 'managed-it'] }. */
  tags: Record<string, string[]>
  /** Lower-cased text the search box matches against. */
  text?: string
}

/**
 * Client-side filters (+ optional search) over a server-rendered grid. Every card is in the HTML,
 * so without JavaScript the full list shows. The state is mirrored in the URL query
 * (?service=network&q=…) so filtered views can be shared; the result count is announced politely.
 */
export function FilterableGrid({
  items,
  children,
  filters,
  search,
  labels,
  gridClassName,
}: {
  items: FilterItem[]
  children: ReactNode
  filters: FilterDef[]
  search?: { label: string; placeholder: string }
  labels: { results: string; empty: string; reset: string; filtersLabel: string }
  gridClassName?: string
}) {
  const id = useId()
  const nodes = Children.toArray(children)
  const [values, setValues] = useState<Record<string, string>>({})
  const [query, setQuery] = useState('')

  // Initial state from the URL (read after hydration, so the page itself stays static/cached).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const initial: Record<string, string> = {}
    for (const f of filters) {
      const v = params.get(f.name)
      if (v && f.options.some((o) => o.value === v)) initial[f.name] = v
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from the URL
    setValues(initial)
    setQuery(params.get('q') ?? '')
  }, [filters])

  const update = (nextValues: Record<string, string>, nextQuery: string) => {
    setValues(nextValues)
    setQuery(nextQuery)
    const params = new URLSearchParams()
    for (const [k, v] of Object.entries(nextValues)) if (v) params.set(k, v)
    if (nextQuery.trim()) params.set('q', nextQuery.trim())
    const qs = params.toString()
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`)
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.map(
      (item) =>
        Object.entries(values).every(([k, v]) => !v || item.tags[k]?.includes(v)) &&
        (!q || (item.text ?? '').includes(q)),
    )
  }, [items, values, query])
  const count = visible.filter(Boolean).length
  const active = Object.values(values).some(Boolean) || query.trim() !== ''

  const control =
    'h-12 w-full rounded-full border border-slate-300 bg-white px-5 text-[0.95rem] text-forest-900 transition hover:border-green-600 focus-visible:border-green-600'

  return (
    <div>
      <form
        role="search"
        aria-label={labels.filtersLabel}
        onSubmit={(e) => e.preventDefault()}
        className="mb-6 grid gap-3 sm:grid-cols-2 lg:flex lg:items-end"
      >
        {search ? (
          <div className="relative lg:flex-1">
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
        {filters.map((f) => (
          <div key={f.name} className="lg:w-64">
            <label
              htmlFor={`${id}-${f.name}`}
              className="mb-1.5 block text-sm font-semibold text-forest-900"
            >
              {f.label}
            </label>
            <div className="relative">
              <select
                id={`${id}-${f.name}`}
                value={values[f.name] ?? ''}
                onChange={(e) => update({ ...values, [f.name]: e.target.value }, query)}
                className={cn(control, 'appearance-none pe-11')}
              >
                <option value="">{f.allLabel}</option>
                {f.options.map((o) => (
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
        ))}
        {active ? (
          <button
            type="button"
            onClick={() => update({}, '')}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold text-green-700 hover:bg-mint-100"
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
        {nodes.map((node, i) => (
          <li key={items[i]?.key ?? i} hidden={!visible[i]} className="h-full">
            {node}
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
