import { PlusMark } from '@/components/brand/plus-mark'
import { cn } from '@/lib/utils'

/** "+" bullet list (the brand motif). */
export function CheckList({
  items,
  tone = 'light',
  className,
}: {
  items: string[]
  tone?: 'light' | 'dark'
  className?: string
}) {
  if (!items.length) return null
  return (
    <ul className={cn('space-y-3', className)}>
      {items.map((p) => (
        <li
          key={p}
          className={cn(
            'flex items-start gap-3',
            tone === 'dark' ? 'text-white/85' : 'text-slate-700',
          )}
        >
          <PlusMark
            className={cn(
              'mt-1 size-3.5 shrink-0',
              tone === 'dark' ? 'text-green-400' : 'text-green-600',
            )}
          />
          {p}
        </li>
      ))}
    </ul>
  )
}
