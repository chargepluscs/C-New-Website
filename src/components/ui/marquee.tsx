import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

/**
 * Infinite horizontal marquee (pure CSS). The items are rendered twice; the second copy is
 * hidden from assistive tech. Pauses on hover/focus; static under prefers-reduced-motion.
 * Direction follows the document (moves the other way in RTL).
 */
export function Marquee({
  children,
  durationSeconds = 40,
  className,
  label,
}: {
  children: ReactNode
  durationSeconds?: number
  className?: string
  label?: string
}) {
  return (
    <div
      className={cn('group/marquee mask-fade-x relative flex overflow-hidden', className)}
      style={{ ['--marquee-duration' as string]: `${durationSeconds}s` }}
      role={label ? 'region' : undefined}
      aria-label={label}
    >
      <div className="animate-marquee flex w-max shrink-0 group-hover/marquee:[animation-play-state:paused] group-focus-within/marquee:[animation-play-state:paused]">
        <ul className="flex shrink-0 items-center gap-4 pe-4">{children}</ul>
        <ul className="flex shrink-0 items-center gap-4 pe-4" aria-hidden="true" inert>
          {children}
        </ul>
      </div>
    </div>
  )
}
