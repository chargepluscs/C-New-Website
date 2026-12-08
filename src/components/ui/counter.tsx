'use client'

import { useEffect, useRef, useState } from 'react'

import { usePrefersReducedMotion } from '@/hooks/use-prefers-reduced-motion'

/**
 * Number that counts up when it scrolls into view.
 * Server render shows the final value (good for SEO / no-JS); the count-up only runs on the client.
 * The Motion library is imported lazily, the first time a counter becomes visible, so it never
 * weighs on the initial page load. Digits are Latin in both languages (consistent with phone
 * numbers and prices).
 */
export function Counter({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  locale,
  durationSeconds = 1.8,
}: {
  value: number
  decimals?: number
  prefix?: string
  suffix?: string
  locale: string
  durationSeconds?: number
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduce = usePrefersReducedMotion()
  const [display, setDisplay] = useState(value)

  useEffect(() => {
    const el = ref.current
    if (!el || reduce) return
    let stop: (() => void) | undefined
    let cancelled = false
    const io = new IntersectionObserver(
      async ([entry]) => {
        if (!entry?.isIntersecting) return
        io.disconnect()
        const { animate } = await import('motion')
        if (cancelled) return
        const controls = animate(0, value, {
          duration: durationSeconds,
          ease: [0.22, 1, 0.36, 1],
          onUpdate: setDisplay,
        })
        stop = () => controls.stop()
      },
      { rootMargin: '0px 0px -10% 0px' },
    )
    io.observe(el)
    return () => {
      cancelled = true
      io.disconnect()
      stop?.()
    }
  }, [reduce, value, durationSeconds])

  const fmt = new Intl.NumberFormat(`${locale}-u-nu-latn`, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })

  return (
    <span ref={ref} dir="ltr" className="tabular-nums">
      {prefix}
      {fmt.format(display)}
      {suffix}
    </span>
  )
}
