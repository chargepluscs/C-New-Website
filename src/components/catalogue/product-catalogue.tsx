'use client'

import { Check, ChevronDown, Copy, GitCompareArrows, MessageCircle, Search, SlidersHorizontal, X } from 'lucide-react'
import Image from 'next/image'
import { useEffect, useId, useMemo, useRef, useState } from 'react'

import type { FilterItem, SortDef } from '@/components/filter/filterable-grid'
import { Link } from '@/i18n/navigation'
import { matchesSearch, normalizeSearch } from '@/lib/search/normalize'
import { cn } from '@/lib/utils'

import { ConditionBadge } from './condition-badge'
import { copyText, waHref } from './share'
import type { CatalogueEntry, CatalogueLabels, Facet, FacetOption } from './types'

const MAX_COMPARE = 3
/** Cards rendered at first and per "Show more": the full stock as cards made the page ~1.9 MB. */
const PAGE_SIZE = 24

type Selected = Record<string, string[]>

/** Does the item pass every filter (except `skip`, for that filter's own counts)? */
const passes = (item: FilterItem, selected: Selected, skip?: string) =>
  Object.entries(selected).every(
    ([name, vals]) => name === skip || !vals.length || vals.some((v) => item.tags[name]?.includes(v)),
  )

/**
 * The product catalogue (§8.1 F), modelled on the Charge+ stock sheet: a filter sidebar of tick
 * boxes (options nested under their parent: Laptops & PCs › Laptops, Intel › Core i5), price-tag
 * cards with the key specs and "Full specs", sort, search, a compare tray for up to three products
 * and WhatsApp-ready text per product.
 *
 * The filters come from the products themselves, so they always match the stock. Ticks in one
 * filter widen the list (Core i5 or Core i7); filters together narrow it (Core i7 and HP). Each
 * option shows how many products it would give with the other filters as they are; options that
 * would give none are greyed out. Filtering runs over the whole list in the browser, but only the
 * first PAGE_SIZE matches are rendered, then more on "Show more" (every product also has its own
 * page, linked from the category pages and the sitemap). Filters, search and sort are mirrored in
 * the URL (?spec-cpu-family=core-i5,core-i7).
 */
export function ProductCatalogue({
  entries,
  items,
  facets,
  sort,
  labels,
  locale,
}: {
  entries: CatalogueEntry[]
  items: FilterItem[]
  facets: Facet[]
  sort: SortDef
  labels: CatalogueLabels
  locale: string
}) {
  const id = useId()
  const [selected, setSelected] = useState<Selected>({})
  const [query, setQuery] = useState('')
  const [order, setOrder] = useState(sort.options[0]?.value ?? '')
  const [panelOpen, setPanelOpen] = useState(false)
  const [compare, setCompare] = useState<string[]>([])
  const [compareOpen, setCompareOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [limit, setLimit] = useState(PAGE_SIZE)
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const fmt = useMemo(() => new Intl.NumberFormat(`${locale}-u-nu-latn`), [locale])

  /* ---------------------------------------------------------------- filters */

  const known = useMemo(
    () => new Map(facets.map((f) => [f.name, new Set(f.options.map((o) => o.value))])),
    [facets],
  )
  const tidy = (s: Selected): Selected =>
    Object.fromEntries(
      Object.entries(s)
        .map(([k, vals]) => [k, [...new Set(vals)].filter((v) => known.get(k)?.has(v))] as const)
        .filter(([, vals]) => vals.length),
    )

  // Initial state from the URL (read after hydration, so the page itself stays static/cached).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const initial: Selected = {}
    for (const f of facets) {
      const v = params.get(f.name)
      if (v) initial[f.name] = v.split(',')
    }
    const s = params.get('sort') ?? ''
    // Reading the URL once after hydration keeps the server HTML static (same as FilterableGrid).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelected(tidy(initial))
    setQuery(params.get('q') ?? '')
    if (sort.options.some((o) => o.value === s)) setOrder(s)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facets, sort])

  const update = (nextSelected: Selected, nextQuery: string, nextOrder = order) => {
    const cleaned = tidy(nextSelected)
    setSelected(cleaned)
    setLimit(PAGE_SIZE)
    setQuery(nextQuery)
    setOrder(nextOrder)
    const params = new URLSearchParams()
    for (const [k, vals] of Object.entries(cleaned)) params.set(k, vals.join(','))
    if (nextQuery.trim()) params.set('q', nextQuery.trim())
    if (nextOrder && nextOrder !== sort.options[0]?.value) params.set('sort', nextOrder)
    const qs = params.toString().replace(/%2C/g, ',')
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`)
  }

  const texts = useMemo(() => items.map((item) => normalizeSearch(item.text)), [items])
  const searched = useMemo(() => items.map((_, i) => matchesSearch(texts[i], query)), [items, texts, query])
  const visible = useMemo(
    () => items.map((item, i) => searched[i] && passes(item, selected)),
    [items, searched, selected],
  )
  const shownCount = visible.filter(Boolean).length
  const activeCount = Object.values(selected).reduce((n, v) => n + v.length, 0)
  const active = activeCount > 0 || query.trim() !== ''

  // Per option: products it would give with the other filters (and the search) as they are.
  const counts = useMemo(() => {
    const out: Record<string, Map<string, number>> = {}
    for (const f of facets) {
      const m = new Map<string, number>()
      items.forEach((item, i) => {
        if (!searched[i] || !passes(item, selected, f.name)) return
        for (const v of item.tags[f.name] ?? []) m.set(v, (m.get(v) ?? 0) + 1)
      })
      out[f.name] = m
    }
    return out
  }, [facets, items, searched, selected])

  /** Tick or untick an option. A parent stands for all its children. */
  const toggle = (f: Facet, o: FacetOption) => {
    const cur = selected[f.name] ?? []
    const children = f.options.filter((c) => c.parent === o.value).map((c) => c.value)
    let next: string[]
    if (children.length) {
      // Parent: on = the parent alone (it covers its children); off = none of them.
      const on = cur.includes(o.value) || children.every((c) => cur.includes(c))
      next = cur.filter((v) => v !== o.value && !children.includes(v))
      if (!on) next.push(o.value)
    } else if (o.parent && cur.includes(o.parent)) {
      // Unticking a child of a ticked parent: keep its siblings.
      const siblings = f.options.filter((c) => c.parent === o.parent && c.value !== o.value).map((c) => c.value)
      next = [...cur.filter((v) => v !== o.parent), ...siblings]
    } else {
      next = cur.includes(o.value) ? cur.filter((v) => v !== o.value) : [...cur, o.value]
      // Every child ticked: the parent stands for them.
      if (o.parent) {
        const siblings = f.options.filter((c) => c.parent === o.parent).map((c) => c.value)
        if (siblings.every((v) => next.includes(v))) next = [...next.filter((v) => !siblings.includes(v)), o.parent]
      }
    }
    update({ ...selected, [f.name]: next }, query)
  }

  const ordered = useMemo(() => {
    const idx = items.map((_, i) => i)
    const opt = sort.options.find((o) => o.value === order)
    if (!opt) return idx
    const dir = opt.dir === 'desc' ? -1 : 1
    const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' })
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
  }, [items, order, sort, locale])
  const shownKeys = useMemo(() => ordered.filter((i) => visible[i]), [ordered, visible])
  const rendered = shownKeys.slice(0, limit)
  const remaining = shownKeys.length - rendered.length

  // The ticked options as removable chips above the list.
  const chips = facets.flatMap((f) =>
    (selected[f.name] ?? []).map((v) => {
      const o = f.options.find((x) => x.value === v)
      const parent = o?.parent ? f.options.find((x) => x.value === o.parent) : undefined
      return { facet: f, option: o!, label: parent ? `${parent.label} › ${o!.label}` : o!.label }
    }),
  ).filter((c) => c.option)

  /* ---------------------------------------------------------------- stats, compare, copy */

  const prices = entries.map((e) => e.price).filter((p): p is number => p !== null)
  const range = prices.length ? `${fmt.format(Math.min(...prices))}–${fmt.format(Math.max(...prices))}` : null
  const byKey = useMemo(() => new Map(entries.map((e) => [e.key, e])), [entries])
  const picked = compare.map((k) => byKey.get(k)).filter((e): e is CatalogueEntry => Boolean(e))
  // While the compare tray is open, lift the floating WhatsApp and assistant buttons above it.
  const trayRef = useRef<HTMLElement>(null)
  const trayOpen = picked.length > 0
  useEffect(() => {
    const el = trayRef.current
    const root = document.documentElement
    if (!trayOpen || !el) return
    const update = () =>
      root.style.setProperty('--cp-fab-lift', `${Math.min(el.offsetHeight, window.innerHeight - 220)}px`)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => {
      ro.disconnect()
      root.style.removeProperty('--cp-fab-lift')
    }
  }, [trayOpen])

  const say = (m: string) => {
    setToast(m)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 2600)
  }

  const toggleCompare = (key: string) => {
    if (compare.includes(key)) {
      const next = compare.filter((k) => k !== key)
      setCompare(next)
      if (next.length < 2) setCompareOpen(false)
      return
    }
    if (compare.length >= MAX_COMPARE) return say(labels.compareFull)
    setCompare([...compare, key])
  }

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      say(labels.copied)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      let ok = false
      try {
        ok = document.execCommand('copy')
      } catch {
        ok = false
      }
      ta.remove()
      say(ok ? labels.copied : labels.copyFailed)
    }
  }

  const price = (e: CatalogueEntry) =>
    e.price !== null ? `${fmt.format(e.price)} ${labels.currency}` : labels.askPrice

  return (
    <div>
      {/* Stats */}
      <dl className="mb-8 flex flex-wrap gap-x-10 gap-y-4">
        <div>
          <dt className="text-xs font-semibold tracking-wider text-slate-500 uppercase rtl:tracking-normal">
            {labels.stats.products}
          </dt>
          <dd className="mt-1 text-3xl font-extrabold text-forest-900 tabular-nums">{entries.length}</dd>
        </div>
        {range ? (
          <div>
            <dt className="text-xs font-semibold tracking-wider text-slate-500 uppercase rtl:tracking-normal">
              {labels.stats.range}
            </dt>
            <dd className="mt-1 text-3xl font-extrabold text-forest-900 tabular-nums">
              <span dir="ltr">{range}</span>{' '}
              <span className="text-base font-bold text-slate-500">{labels.currency}</span>
            </dd>
          </div>
        ) : null}
      </dl>

      <div className="grid gap-8 lg:grid-cols-[16.5rem_minmax(0,1fr)] lg:items-start">
        {/* Filter sidebar (a panel under a button on small screens) */}
        <aside
          id={`${id}-filters`}
          aria-label={labels.filtersLabel}
          className={cn(
            'rounded-3xl border border-slate-200 bg-white p-5 shadow-soft lg:sticky lg:top-[5.5rem] lg:block lg:max-h-[calc(100svh-7rem)] lg:overflow-y-auto',
            panelOpen ? 'block' : 'hidden',
          )}
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold text-forest-900">{labels.filtersTitle}</h3>
            {activeCount ? (
              <button
                type="button"
                onClick={() => update({}, query)}
                className="text-sm font-semibold text-green-700 hover:underline"
              >
                {labels.reset}
              </button>
            ) : null}
          </div>
          <div className="mt-2 divide-y divide-slate-100">
            {facets.map((f) => (
              <FacetGroup
                key={f.name}
                facet={f}
                id={`${id}-${f.name}`}
                selected={selected[f.name] ?? []}
                counts={counts[f.name]}
                onToggle={(o) => toggle(f, o)}
              />
            ))}
          </div>
        </aside>

        {/* Results */}
        <div className="min-w-0">
          <form
            role="search"
            aria-label={labels.search}
            onSubmit={(e) => e.preventDefault()}
            className="mb-4 flex flex-wrap items-center gap-3"
          >
            <button
              type="button"
              aria-expanded={panelOpen}
              aria-controls={`${id}-filters`}
              onClick={() => setPanelOpen(!panelOpen)}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold text-forest-900 hover:border-green-600 lg:hidden"
            >
              <SlidersHorizontal aria-hidden className="size-4" />
              {panelOpen ? labels.hideFilters : labels.showFilters}
              {activeCount ? (
                <span className="grid size-5 place-items-center rounded-full bg-green-600 text-xs text-white tabular-nums">
                  {activeCount}
                </span>
              ) : null}
            </button>
            <div className="relative min-w-0 flex-1 basis-56">
              <label htmlFor={`${id}-q`} className="sr-only">
                {labels.search}
              </label>
              <Search aria-hidden className="pointer-events-none absolute start-4 top-3 size-5 text-slate-400" />
              <input
                id={`${id}-q`}
                type="search"
                value={query}
                placeholder={labels.searchPlaceholder}
                onChange={(e) => update(selected, e.target.value)}
                className="h-11 w-full rounded-full border border-slate-300 bg-white ps-11 pe-4 text-[0.95rem] text-forest-900 transition hover:border-green-600 focus-visible:border-green-600"
              />
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor={`${id}-sort`} className="text-sm font-semibold text-forest-900">
                {labels.sort}
              </label>
              <div className="relative">
                <select
                  id={`${id}-sort`}
                  value={order}
                  onChange={(e) => update(selected, query, e.target.value)}
                  className="h-11 appearance-none rounded-full border border-slate-300 bg-white ps-4 pe-10 text-sm text-forest-900 transition hover:border-green-600 focus-visible:border-green-600"
                >
                  {sort.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <ChevronDown aria-hidden className="pointer-events-none absolute end-3.5 top-3 size-5 text-forest-900" />
              </div>
            </div>
          </form>

          <div className="mb-6 flex flex-wrap items-center gap-2">
            <p role="status" aria-live="polite" className="me-2 text-sm text-slate-600 tabular-nums">
              {labels.shown.replace('{shown}', String(shownCount)).replace('{total}', String(items.length))}
            </p>
            {chips.map((c) => (
              <button
                key={`${c.facet.name}-${c.option.value}`}
                type="button"
                onClick={() => toggle(c.facet, c.option)}
                className="inline-flex items-center gap-1.5 rounded-full bg-mint-100 py-1 ps-3 pe-2 text-sm font-semibold text-forest-900 hover:bg-mint-200"
              >
                {c.label}
                <X aria-hidden className="size-3.5" />
                <span className="sr-only">
                  ({labels.removeFilter}: {c.facet.label})
                </span>
              </button>
            ))}
            {active ? (
              <button
                type="button"
                onClick={() => update({}, '')}
                className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-sm font-semibold text-green-700 hover:underline"
              >
                {labels.reset}
              </button>
            ) : null}
          </div>

          <ul className="grid items-start gap-5 sm:grid-cols-2 2xl:grid-cols-3">
            {rendered.map((i) => {
              const e = entries[i]
              return (
                <li key={e.key}>
                  <ProductStockCard
                    entry={e}
                    labels={labels}
                    price={price(e)}
                    compared={compare.includes(e.key)}
                    onCompare={() => toggleCompare(e.key)}
                    waHref={waHref(e, labels, fmt)}
                    onCopy={() => copy(copyText(e, labels, fmt))}
                  />
                </li>
              )
            })}
          </ul>
          {remaining > 0 ? (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => setLimit(limit + PAGE_SIZE)}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-slate-300 bg-white px-6 text-sm font-semibold text-forest-900 transition hover:border-green-600"
              >
                <ChevronDown aria-hidden className="size-4" />
                {labels.showMore.replace('{count}', String(Math.min(PAGE_SIZE, remaining)))}
              </button>
            </div>
          ) : null}
          {shownCount === 0 ? (
            <p className="rounded-3xl border border-dashed border-slate-300 p-10 text-center text-slate-600">
              {labels.empty}
            </p>
          ) : null}
          <p className="mt-10 max-w-3xl text-sm text-slate-500">{labels.note}</p>
        </div>
      </div>

      {/* Compare tray */}
      {picked.length ? (
        <>
          <div aria-hidden className="h-24" />
          <section
            ref={trayRef}
            aria-label={labels.compareTray}
            className="fixed inset-x-0 bottom-0 z-[45] border-t border-slate-200 bg-white/97 shadow-[0_-10px_30px_-12px_rgb(7_20_11/0.25)] backdrop-blur"
          >
            <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
              <p className="min-w-0 flex-1 text-sm text-slate-600">
                <b className="text-forest-900 tabular-nums">
                  {picked.length}/{MAX_COMPARE}
                </b>{' '}
                · {picked.map((e) => e.title).join(' · ')}
                {picked.length < 2 ? <> · {labels.comparePickMore}</> : null}
              </p>
              <button
                type="button"
                onClick={() => {
                  setCompare([])
                  setCompareOpen(false)
                }}
                className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-forest-900 hover:border-green-600"
              >
                {labels.compareClear}
              </button>
              <button
                type="button"
                disabled={picked.length < 2}
                aria-expanded={compareOpen}
                aria-controls={`${id}-cmp`}
                onClick={() => setCompareOpen(!compareOpen)}
                className="rounded-full bg-green-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {compareOpen ? labels.compareHide : labels.compareShow}
              </button>
            </div>
            <div id={`${id}-cmp`} hidden={!compareOpen || picked.length < 2}>
              {compareOpen && picked.length >= 2 ? (
                <CompareTable entries={picked} labels={labels} price={price} onRemove={toggleCompare} />
              ) : null}
            </div>
          </section>
        </>
      ) : null}

      {toast ? (
        <p
          role="status"
          className="fixed bottom-28 left-1/2 z-50 -translate-x-1/2 rounded-full bg-forest-950 px-5 py-2.5 text-sm text-white shadow-lg"
        >
          {toast}
        </p>
      ) : null}
    </div>
  )
}

/* ------------------------------------------------------------------ Filter group */

function FacetGroup({
  facet,
  id,
  selected,
  counts,
  onToggle,
}: {
  facet: Facet
  id: string
  selected: string[]
  counts: Map<string, number>
  onToggle: (o: FacetOption) => void
}) {
  const top = facet.options.filter((o) => !o.parent)
  const childrenOf = (o: FacetOption) => facet.options.filter((c) => c.parent === o.value)
  return (
    <details open className="group/facet py-3">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 py-1 text-sm font-bold text-forest-900 [&::-webkit-details-marker]:hidden">
        <span id={id}>{facet.label}</span>
        <ChevronDown aria-hidden className="size-4 text-slate-500 transition group-open/facet:rotate-180" />
      </summary>
      <ul role="group" aria-labelledby={id} className="mt-2 space-y-1">
        {top.map((o) => {
          const kids = childrenOf(o)
          const parentOn = selected.includes(o.value)
          const some = kids.some((k) => selected.includes(k.value))
          return (
            <li key={o.value}>
              <FacetCheckbox
                option={o}
                count={counts.get(o.value) ?? 0}
                checked={parentOn}
                indeterminate={!parentOn && some}
                onToggle={onToggle}
                strong={kids.length > 0}
              />
              {kids.length ? (
                <ul className="ms-6 mt-1 space-y-1 border-s border-slate-200 ps-2">
                  {kids.map((k) => (
                    <li key={k.value}>
                      <FacetCheckbox
                        option={k}
                        count={counts.get(k.value) ?? 0}
                        checked={parentOn || selected.includes(k.value)}
                        onToggle={onToggle}
                      />
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          )
        })}
      </ul>
    </details>
  )
}

function FacetCheckbox({
  option,
  count,
  checked,
  indeterminate = false,
  strong = false,
  onToggle,
}: {
  option: FacetOption
  count: number
  checked: boolean
  indeterminate?: boolean
  strong?: boolean
  onToggle: (o: FacetOption) => void
}) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate
  }, [indeterminate])
  const disabled = count === 0 && !checked
  return (
    <label
      className={cn(
        'flex cursor-pointer items-center gap-2.5 rounded-lg px-1.5 py-1 text-sm transition hover:bg-mint-50',
        disabled && 'cursor-not-allowed opacity-45 hover:bg-transparent',
      )}
    >
      <input
        ref={ref}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={() => onToggle(option)}
        className="size-4 shrink-0 cursor-pointer accent-green-600 [color-scheme:light] disabled:cursor-not-allowed"
      />
      <span className={cn('min-w-0 flex-1 text-forest-900', strong && 'font-semibold')}>
        <bdi>{option.label}</bdi>
      </span>
      <span className="text-xs text-slate-500 tabular-nums">{count}</span>
    </label>
  )
}

/* ------------------------------------------------------------------ Card */

function ProductStockCard({
  entry: e,
  labels,
  price,
  compared,
  waHref,
  onCompare,
  onCopy,
}: {
  entry: CatalogueEntry
  labels: CatalogueLabels
  price: string
  waHref: string
  compared: boolean
  onCompare: () => void
  onCopy: () => void
}) {
  return (
    <article
      className={cn(
        'flex flex-col gap-5 rounded-3xl border bg-white p-6 shadow-soft transition',
        compared ? 'border-green-600 ring-1 ring-green-600' : 'border-slate-200 hover:border-green-500/40',
      )}
    >
      {e.image ? (
        <div className="relative -mx-2 -mt-2 aspect-[16/10] overflow-hidden rounded-2xl bg-mint-50">
          <Image src={e.image} alt="" fill sizes="(min-width: 1280px) 30vw, (min-width: 640px) 45vw, 100vw" className="object-contain p-4" />
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold tracking-wider text-green-700 uppercase rtl:tracking-normal">
          {e.subtitle}
        </span>
        <ConditionBadge condition={e.condition} label={labels.conditions[e.condition]} />
        {!e.inStock ? (
          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-600/20 ring-inset">
            {labels.outOfStock}
          </span>
        ) : null}
      </div>

      <div className="flex items-start justify-between gap-4">
        <h3 className="text-xl leading-snug font-bold text-forest-900">
          <Link href={e.href} className="hover:text-green-700 hover:underline">
            {e.title}
          </Link>
        </h3>
        <p
          className={cn(
            'shrink-0 text-end leading-none',
            e.price !== null
              ? 'bg-green-400 py-2 ps-5 pe-3 text-forest-950 [clip-path:polygon(10px_0,100%_0,100%_100%,10px_100%,0_50%)] rtl:ps-3 rtl:pe-5 rtl:[clip-path:polygon(0_0,calc(100%-10px)_0,100%_50%,calc(100%-10px)_100%,0_100%)]'
              : 'rounded-full border border-dashed border-slate-300 px-3 py-2 text-sm font-semibold text-slate-600',
          )}
        >
          {e.price !== null ? (
            <>
              <span className="sr-only">{labels.price}: </span>
              <span className="block text-[0.65rem] font-bold tracking-widest uppercase rtl:tracking-normal">
                {labels.currency}
              </span>
              <span className="text-2xl font-extrabold tabular-nums">{price.replace(` ${labels.currency}`, '')}</span>
            </>
          ) : (
            labels.askPrice
          )}
        </p>
      </div>

      {e.card.length ? <SpecList specs={e.card} /> : null}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={compared}
          onClick={onCompare}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition',
            compared
              ? 'border-green-600 bg-green-600 text-white'
              : 'border-slate-300 text-forest-900 hover:border-green-600',
          )}
        >
          {compared ? <Check aria-hidden className="size-4" /> : <GitCompareArrows aria-hidden className="size-4" />}
          {compared ? labels.compareAdded : labels.compare}
        </button>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full bg-whatsapp px-3.5 py-2 text-sm font-semibold text-forest-950 transition hover:brightness-95"
        >
          <MessageCircle aria-hidden className="size-4" />
          {labels.askWhatsapp}
          <span className="sr-only"> ({labels.opensWhatsapp})</span>
        </a>
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-3.5 py-2 text-sm font-semibold text-forest-900 transition hover:border-green-600"
        >
          <Copy aria-hidden className="size-4" />
          {labels.copy}
        </button>
      </div>

      {e.more.length || e.bestFor ? (
        <details className="group border-t border-slate-100 pt-4">
          <summary className="flex cursor-pointer list-none items-center gap-1.5 text-sm font-semibold text-green-700 [&::-webkit-details-marker]:hidden">
            <ChevronDown aria-hidden className="size-4 transition group-open:rotate-180" />
            {labels.fullSpecs}
          </summary>
          <div className="mt-4">
            <SpecList
              specs={[
                ...e.more,
                ...(e.bestFor ? [{ key: 'best-for', label: labels.bestFor, value: e.bestFor }] : []),
              ]}
            />
          </div>
        </details>
      ) : null}
    </article>
  )
}

function SpecList({ specs }: { specs: CatalogueEntry['card'] }) {
  return (
    <dl className="grid grid-cols-[6rem_1fr] gap-x-3 gap-y-2.5 text-sm">
      {specs.map((s, i) => (
        <div key={`${s.key ?? s.label}-${i}`} className="contents">
          <dt className="pt-0.5 text-xs font-semibold tracking-wide text-slate-500 uppercase rtl:tracking-normal">
            {s.label}
          </dt>
          <dd className="min-w-0 text-forest-900">
            <bdi>{s.value}</bdi>
            {s.detail ? (
              <span className="mt-0.5 block text-[0.8rem] text-slate-500">
                <bdi>{s.detail}</bdi>
              </span>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/* ------------------------------------------------------------------ Compare table */

function CompareTable({
  entries,
  labels,
  price,
  onRemove,
}: {
  entries: CatalogueEntry[]
  labels: CatalogueLabels
  price: (e: CatalogueEntry) => string
  onRemove: (key: string) => void
}) {
  // Rows: every spec label any of them has, in the order they first appear.
  const rows: string[] = []
  for (const e of entries) for (const s of [...e.card, ...e.more]) if (!rows.includes(s.label)) rows.push(s.label)
  const cell = (e: CatalogueEntry, label: string) => [...e.card, ...e.more].find((s) => s.label === label)
  return (
    <div className="mx-auto max-h-[55vh] max-w-7xl overflow-auto px-4 pb-4 sm:px-6">
      <table className="w-full min-w-[40rem] border-collapse text-sm">
        <thead className="sticky top-0 bg-white">
          <tr>
            <td className="w-32" />
            {entries.map((e) => (
              <th key={e.key} scope="col" className="border-b border-slate-200 px-3 py-2 text-start align-bottom">
                <span className="flex items-start justify-between gap-2">
                  <Link href={e.href} className="text-base font-bold text-forest-900 hover:text-green-700">
                    {e.title}
                  </Link>
                  <button
                    type="button"
                    onClick={() => onRemove(e.key)}
                    className="rounded-full p-1 text-slate-500 hover:bg-mint-100 hover:text-forest-900"
                  >
                    <X aria-hidden className="size-4" />
                    <span className="sr-only">
                      {labels.compareRemove} {e.title}
                    </span>
                  </button>
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row" className="border-b border-slate-100 px-3 py-2 text-start text-xs font-semibold text-slate-500 uppercase rtl:tracking-normal">
              {labels.price}
            </th>
            {entries.map((e) => (
              <td key={e.key} className="border-b border-slate-100 px-3 py-2 font-bold text-forest-900 tabular-nums">
                <bdi>{price(e)}</bdi>
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row" className="border-b border-slate-100 px-3 py-2 text-start text-xs font-semibold text-slate-500 uppercase rtl:tracking-normal">
              {labels.condition}
            </th>
            {entries.map((e) => (
              <td key={e.key} className="border-b border-slate-100 px-3 py-2 text-slate-700">
                {labels.conditions[e.condition]}
              </td>
            ))}
          </tr>
          {rows.map((label) => (
            <tr key={label}>
              <th scope="row" className="border-b border-slate-100 px-3 py-2 text-start align-top text-xs font-semibold text-slate-500 uppercase rtl:tracking-normal">
                {label}
              </th>
              {entries.map((e) => {
                const s = cell(e, label)
                return (
                  <td key={e.key} className="border-b border-slate-100 px-3 py-2 align-top text-forest-900">
                    {s ? (
                      <>
                        <bdi>{s.value}</bdi>
                        {s.detail ? (
                          <span className="block text-[0.8rem] text-slate-500">
                            <bdi>{s.detail}</bdi>
                          </span>
                        ) : null}
                      </>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
          <tr>
            <th scope="row" className="px-3 py-2 text-start align-top text-xs font-semibold text-slate-500 uppercase rtl:tracking-normal">
              {labels.bestFor}
            </th>
            {entries.map((e) => (
              <td key={e.key} className="px-3 py-2 align-top text-forest-900">
                {e.bestFor ?? <span className="text-slate-400">—</span>}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  )
}
