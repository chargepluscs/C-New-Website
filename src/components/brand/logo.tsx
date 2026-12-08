import { cn } from '@/lib/utils'

import { PlusMark } from './plus-mark'

/**
 * Charge+ wordmark, rebuilt in HTML so it is crisp at any size and works on dark backgrounds.
 * PLACEHOLDER: swap for the official SVG logo once supplied (plan §14).
 */
export function Logo({
  tone = 'dark',
  className,
}: {
  tone?: 'dark' | 'light'
  className?: string
}) {
  return (
    <span
      dir="ltr"
      className={cn(
        'inline-flex items-center gap-1 font-sans text-2xl leading-none font-bold tracking-[-0.04em]',
        tone === 'dark' ? 'text-white' : 'text-forest-900',
        className,
      )}
    >
      charge
      <PlusMark
        className={cn(
          'size-[0.7em] translate-y-[0.06em]',
          tone === 'dark' ? 'text-green-400' : 'text-green-500',
        )}
      />
      <span className="sr-only">plus</span>
    </span>
  )
}

/** The brand name inside running text: always LTR, even in Arabic. */
export function Brand({ className }: { className?: string }) {
  return (
    <bdi dir="ltr" className={className}>
      Charge+
    </bdi>
  )
}
