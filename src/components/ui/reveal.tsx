'use client'

import { useEffect, useRef, useState, type HTMLAttributes } from 'react'

import { cn } from '@/lib/utils'

/**
 * Fades/slides its children in when scrolled into view.
 * Server-rendered content stays visible without JS (the hidden state only applies once the
 * `js-reveal` class is set on <html>), and under prefers-reduced-motion (see globals.css).
 */
export function Reveal({
  as: Tag = 'div',
  delay = 0,
  className,
  style,
  ...props
}: HTMLAttributes<HTMLElement> & { as?: 'div' | 'li' | 'article'; delay?: number }) {
  const ref = useRef<HTMLElement>(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setShown(true)
          io.disconnect()
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <Tag
      ref={ref as never}
      data-reveal={shown ? 'shown' : 'hidden'}
      className={cn(className)}
      style={{ ...style, ['--reveal-delay' as string]: `${delay}ms` }}
      {...props}
    />
  )
}
