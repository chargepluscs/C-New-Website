'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useRef, type ReactNode } from 'react'

import { usePrefersReducedMotion } from '@/hooks/use-prefers-reduced-motion'
import { cn } from '@/lib/utils'

/**
 * Horizontal scroll-snap carousel with previous/next buttons. Works with touch, trackpad and
 * keyboard (Tab moves through the cards). RTL aware: "next" scrolls toward the inline end.
 * Children must be <li> elements.
 */
export function Carousel({
  children,
  label,
  prevLabel,
  nextLabel,
  tone = 'light',
  className,
}: {
  children: ReactNode
  label: string
  prevLabel: string
  nextLabel: string
  tone?: 'light' | 'dark'
  className?: string
}) {
  const ref = useRef<HTMLUListElement>(null)
  const reduce = usePrefersReducedMotion()

  const go = (dir: 1 | -1) => {
    const el = ref.current
    if (!el) return
    const rtl = getComputedStyle(el).direction === 'rtl'
    const first = el.firstElementChild as HTMLElement | null
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0
    const step = first ? first.offsetWidth + gap : el.clientWidth * 0.8
    el.scrollBy({ left: dir * step * (rtl ? -1 : 1), behavior: reduce ? 'auto' : 'smooth' })
  }

  const btn = cn(
    'grid size-11 place-items-center rounded-full border transition',
    tone === 'dark'
      ? 'border-white/20 text-white hover:border-green-400 hover:text-green-400'
      : 'border-forest-900/20 text-forest-900 hover:border-green-600 hover:bg-white hover:text-green-600',
  )

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label} className={className}>
      <div className="mb-6 flex justify-end gap-2">
        <button type="button" className={btn} onClick={() => go(-1)} aria-label={prevLabel}>
          <ChevronLeft aria-hidden className="size-5 rtl:-scale-x-100" />
        </button>
        <button type="button" className={btn} onClick={() => go(1)} aria-label={nextLabel}>
          <ChevronRight aria-hidden className="size-5 rtl:-scale-x-100" />
        </button>
      </div>
      <ul
        ref={ref}
        className="scrollbar-none -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-5 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0"
      >
        {children}
      </ul>
    </div>
  )
}
