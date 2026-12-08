import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

type CardTone = 'light' | 'dark' | 'glass'

const tones: Record<CardTone, string> = {
  light: 'border border-slate-200/80 bg-white shadow-soft',
  dark: 'border border-white/10 bg-forest-900/40',
  glass: 'border border-white/10 bg-white/[0.04] backdrop-blur-md',
}

/** Rounded card. Add `interactive` when the whole card is a link target. */
export function Card({
  tone = 'light',
  interactive,
  className,
  ...props
}: ComponentProps<'div'> & { tone?: CardTone; interactive?: boolean }) {
  return (
    <div
      className={cn(
        'relative rounded-2xl p-6 sm:p-7',
        tones[tone],
        interactive &&
          'transition duration-300 hover:-translate-y-1 focus-within:-translate-y-1 ' +
            (tone === 'light'
              ? 'hover:border-green-500/40 hover:shadow-lg'
              : 'hover:border-green-400/40 hover:shadow-glow'),
        className,
      )}
      {...props}
    />
  )
}

/** Rounded square icon holder. */
export function IconBadge({
  tone = 'light',
  className,
  ...props
}: ComponentProps<'span'> & { tone?: 'light' | 'dark' }) {
  return (
    <span
      className={cn(
        'inline-grid size-12 shrink-0 place-items-center rounded-xl [&_svg]:size-6',
        tone === 'dark'
          ? 'bg-green-400/10 text-green-400 ring-1 ring-green-400/20'
          : 'bg-mint-100 text-green-700',
        className,
      )}
      {...props}
    />
  )
}
