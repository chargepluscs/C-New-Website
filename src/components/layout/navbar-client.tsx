'use client'

import { ArrowUpRight, ChevronDown, Globe, Menu, X } from 'lucide-react'
import { useLocale } from 'next-intl'
import { useCallback, useEffect, useId, useRef, useState } from 'react'

import { Logo } from '@/components/brand/logo'
import { buttonVariants } from '@/components/ui/button'
import { Link, usePathname } from '@/i18n/navigation'
import { cn } from '@/lib/utils'

export type NavLink = { label: string; href: string }
export type NavGroup = NavLink & { allLabel: string; children: NavLink[] }

type Labels = {
  home: string
  open: string
  close: string
  nav: string
  lang: string
  langLabel: string
  external: string
}

const isGroup = (i: NavLink | NavGroup): i is NavGroup => 'children' in i

/**
 * Glass floating pill navigation. Shrinks once the page scrolls, collapses into a full-width
 * panel below `lg`. Dropdowns open on click or hover, close on Escape / outside click.
 */
export function NavbarClient({
  items,
  portal,
  cta,
  labels,
}: {
  items: (NavLink | NavGroup)[]
  portal: NavLink | null
  cta: NavLink
  labels: Labels
}) {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const panelId = useId()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!mobileOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMobileOpen(false)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [mobileOpen])

  const closeMobile = useCallback(() => setMobileOpen(false), [])

  return (
    <header
      className={cn(
        'fixed inset-x-0 z-50 px-3 transition-[top] duration-300 sm:px-4',
        scrolled || mobileOpen ? 'top-3' : 'top-14',
      )}
    >
      <div
        className={cn(
          'mx-auto flex items-center justify-between gap-3 rounded-full border border-white/10 ps-5 pe-2 text-white shadow-[0_8px_32px_-12px_rgb(0_0_0/0.6)] backdrop-blur-xl transition-all duration-300',
          scrolled ? 'max-w-5xl bg-forest-950/80 py-1.5' : 'max-w-6xl bg-forest-950/45 py-2.5',
        )}
      >
        <Link
          href="/"
          aria-label={labels.home}
          className="shrink-0 rounded-full py-1"
          onClick={closeMobile}
        >
          <Logo className={cn('transition-all', scrolled ? 'text-xl' : 'text-[1.4rem]')} />
        </Link>

        <nav aria-label={labels.nav} className="hidden lg:block">
          <ul className="flex items-center gap-0.5">
            {items.map((item) =>
              isGroup(item) ? (
                <li key={item.label}>
                  <Dropdown group={item} />
                </li>
              ) : (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="block rounded-full px-3 py-2 text-sm whitespace-nowrap text-white/80 transition hover:bg-white/10 hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ),
            )}
            {portal ? (
              <li>
                <a
                  href={portal.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 rounded-full px-3 py-2 text-sm whitespace-nowrap text-white/80 transition hover:bg-white/10 hover:text-white"
                >
                  {portal.label}
                  <ArrowUpRight aria-hidden className="size-3.5 rtl:-scale-x-100" />
                  <span className="sr-only">({labels.external})</span>
                </a>
              </li>
            ) : null}
          </ul>
        </nav>

        <div className="flex items-center gap-1.5">
          <LocaleSwitch labels={labels} className="hidden sm:flex" />
          <Link
            href={cta.href}
            className={cn(buttonVariants({ size: 'sm' }), 'hidden sm:inline-flex')}
          >
            {cta.label}
          </Link>
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full text-white hover:bg-white/10 lg:hidden"
            aria-expanded={mobileOpen}
            aria-controls={panelId}
            aria-label={mobileOpen ? labels.close : labels.open}
            onClick={() => setMobileOpen((o) => !o)}
          >
            {mobileOpen ? (
              <X aria-hidden className="size-5" />
            ) : (
              <Menu aria-hidden className="size-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile panel */}
      <div
        id={panelId}
        hidden={!mobileOpen}
        className="mx-auto mt-2 max-h-[calc(100svh-6rem)] max-w-6xl overflow-y-auto rounded-3xl border border-white/10 bg-forest-950/95 p-3 text-white shadow-2xl backdrop-blur-xl lg:hidden"
      >
        <nav aria-label={labels.nav}>
          <ul className="divide-y divide-white/5">
            {items.map((item) => (
              <li key={item.label}>
                <Link
                  href={item.href}
                  onClick={closeMobile}
                  className="block rounded-xl px-4 py-3.5 text-lg font-semibold hover:bg-white/5"
                >
                  {item.label}
                </Link>
                {isGroup(item) ? (
                  <ul className="mb-2 grid grid-cols-1 gap-x-2 ps-4 min-[420px]:grid-cols-2">
                    {item.children.map((c) => (
                      <li key={c.label}>
                        <Link
                          href={c.href}
                          onClick={closeMobile}
                          className="block rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/5 hover:text-white"
                        >
                          {c.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
            {portal ? (
              <li>
                <a
                  href={portal.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 rounded-xl px-4 py-3.5 text-lg font-semibold hover:bg-white/5"
                >
                  {portal.label}
                  <ArrowUpRight aria-hidden className="size-4 rtl:-scale-x-100" />
                  <span className="sr-only">({labels.external})</span>
                </a>
              </li>
            ) : null}
          </ul>
        </nav>
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 px-1 pt-4">
          <Link
            href={cta.href}
            onClick={closeMobile}
            className={cn(buttonVariants({ size: 'md' }), 'flex-1')}
          >
            {cta.label}
          </Link>
          <LocaleSwitch labels={labels} />
        </div>
      </div>
    </header>
  )
}

function LocaleSwitch({ labels, className }: { labels: Labels; className?: string }) {
  const locale = useLocale()
  const pathname = usePathname()
  const other = locale === 'ar' ? 'en' : 'ar'
  return (
    <Link
      href={pathname}
      locale={other}
      hrefLang={other}
      lang={other}
      aria-label={labels.langLabel}
      className={cn(
        'flex h-10 items-center gap-1.5 rounded-full px-3 text-sm text-white/80 transition hover:bg-white/10 hover:text-white',
        className,
      )}
    >
      <Globe aria-hidden className="size-4" />
      <span className={other === 'ar' ? 'font-arabic' : 'font-sans'}>{labels.lang}</span>
    </Link>
  )
}

function Dropdown({ group }: { group: NavGroup }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const id = useId()

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        ref.current?.querySelector('button')?.focus()
      }
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false)
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1 rounded-full px-3 py-2 text-sm whitespace-nowrap text-white/80 transition hover:bg-white/10 hover:text-white aria-expanded:bg-white/10 aria-expanded:text-white"
      >
        {group.label}
        <ChevronDown
          aria-hidden
          className={cn('size-3.5 transition-transform', open && 'rotate-180')}
        />
      </button>
      <div id={id} hidden={!open} className="absolute start-0 top-full pt-3">
        <ul className="w-72 rounded-2xl border border-white/10 bg-forest-950/95 p-2 shadow-2xl backdrop-blur-xl">
          {group.children.map((c) => (
            <li key={c.label}>
              <Link
                href={c.href}
                onClick={() => setOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-sm text-white/80 hover:bg-white/5 hover:text-green-400"
              >
                {c.label}
              </Link>
            </li>
          ))}
          <li className="mt-1 border-t border-white/10 pt-1">
            <Link
              href={group.href}
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-green-400 hover:bg-white/5"
            >
              {group.allLabel}
            </Link>
          </li>
        </ul>
      </div>
    </div>
  )
}
