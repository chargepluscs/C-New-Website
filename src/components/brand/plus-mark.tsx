import { cn } from '@/lib/utils'

/** The Charge+ "+": four rounded bars with a gap in the middle, as in the logo. */
export function PlusMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn('size-4', className)}
      fill="currentColor"
    >
      <rect x="10" y="1" width="4" height="8" rx="2" />
      <rect x="10" y="15" width="4" height="8" rx="2" />
      <rect x="1" y="10" width="8" height="4" rx="2" />
      <rect x="15" y="10" width="8" height="4" rx="2" />
    </svg>
  )
}
