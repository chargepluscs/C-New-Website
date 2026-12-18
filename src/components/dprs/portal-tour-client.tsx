'use client'

import { Maximize2 } from 'lucide-react'
import Image from 'next/image'
import { type KeyboardEvent, useId, useRef, useState } from 'react'

import { cn } from '@/lib/utils'

export type TourStep = { title: string; body?: string | null; src: string; full: string; alt: string }

/**
 * Screenshot tour: a tab per screen (keyboard: arrow keys, Home/End) and the matching screenshot
 * in a browser frame. Stacks on small screens with the tabs as a scrollable row.
 */
export function PortalTourClient({ steps, openLabel }: { steps: TourStep[]; openLabel: string }) {
  const [index, setIndex] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const id = useId()
  const current = steps[index]!

  const onKey = (e: KeyboardEvent) => {
    const rtl = document.documentElement.dir === 'rtl'
    const keys: Record<string, number> = {
      ArrowDown: 1,
      ArrowUp: -1,
      ArrowRight: rtl ? -1 : 1,
      ArrowLeft: rtl ? 1 : -1,
    }
    let next = index
    if (e.key in keys) next = (index + keys[e.key]! + steps.length) % steps.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = steps.length - 1
    else return
    e.preventDefault()
    setIndex(next)
    tabs.current[next]?.focus()
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,20rem)_1fr] lg:gap-12">
      <div
        role="tablist"
        aria-orientation="vertical"
        onKeyDown={onKey}
        className="-mx-5 flex snap-x gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0"
      >
        {steps.map((s, i) => {
          const on = i === index
          return (
            <button
              key={s.src}
              ref={(el) => {
                tabs.current[i] = el
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${i}`}
              aria-selected={on}
              aria-controls={`${id}-panel`}
              tabIndex={on ? 0 : -1}
              onClick={() => setIndex(i)}
              className={cn(
                'shrink-0 snap-start rounded-2xl border px-4 py-3 text-start transition lg:px-5 lg:py-4',
                on
                  ? 'border-green-400/50 bg-green-400/10 text-white'
                  : 'border-white/10 text-white/65 hover:border-white/25 hover:text-white',
              )}
            >
              <span className="flex items-center gap-3">
                <span
                  aria-hidden
                  className={cn(
                    'grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold tabular-nums',
                    on ? 'bg-green-400 text-forest-950' : 'bg-white/10 text-white/70',
                  )}
                >
                  {i + 1}
                </span>
                <span className="font-semibold whitespace-nowrap lg:whitespace-normal">{s.title}</span>
              </span>
              {s.body ? (
                <span className={cn('mt-2 hidden text-sm leading-relaxed text-white/65 lg:ps-10', on && 'lg:block')}>
                  {s.body}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>

      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${index}`}>
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/5 shadow-2xl">
          <div className="flex items-center gap-3 border-b border-white/10 px-4 py-2.5">
            <span aria-hidden className="flex gap-1.5">
              <span className="size-2.5 rounded-full bg-white/15" />
              <span className="size-2.5 rounded-full bg-white/15" />
              <span className="size-2.5 rounded-full bg-white/15" />
            </span>
            <span className="truncate text-xs text-white/55">DPRS · {current.title}</span>
            <a
              href={current.full}
              target="_blank"
              rel="noopener"
              className="ms-auto inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-white/60 transition hover:bg-white/10 hover:text-white"
            >
              <Maximize2 aria-hidden className="size-3.5" />
              {openLabel}
            </a>
          </div>
          <div className="relative aspect-[16/10] bg-slate-100">
            {steps.map((s, i) => (
              <Image
                key={s.src}
                src={s.src}
                alt={s.alt}
                fill
                sizes="(min-width: 1280px) 60vw, (min-width: 1024px) 65vw, 100vw"
                className={cn(
                  'object-cover object-top transition-opacity duration-300',
                  i === index ? 'opacity-100' : 'pointer-events-none opacity-0',
                )}
                aria-hidden={i !== index}
                // Only the first screen loads eagerly; the others load once the section is near.
                loading={i === 0 ? 'eager' : 'lazy'}
              />
            ))}
          </div>
        </div>
        {current.body ? <p className="mt-5 text-white/70 lg:hidden">{current.body}</p> : null}
      </div>
    </div>
  )
}
