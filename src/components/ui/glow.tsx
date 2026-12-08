import { cn } from '@/lib/utils'

type Blob = { className: string; color: string; opacity?: number; delay?: number }

const defaults: Blob[] = [
  { className: '-start-48 -top-56 size-[38rem]', color: 'var(--color-green-500)', opacity: 0.55 },
  {
    className: '-end-40 top-1/4 size-[34rem]',
    color: 'var(--color-green-400)',
    opacity: 0.35,
    delay: -6,
  },
  {
    className: 'start-1/3 -bottom-64 size-[30rem]',
    color: 'var(--color-teal-400)',
    opacity: 0.18,
    delay: -12,
  },
]

/** Drifting green glow blobs (decorative). Pure CSS; frozen under reduced motion. */
export function GlowBlobs({ blobs = defaults, className }: { blobs?: Blob[]; className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 -z-10 overflow-hidden', className)}
    >
      {blobs.map((b, i) => (
        <div
          key={i}
          className={cn('glow-blob', b.className)}
          style={{
            ['--blob-color' as string]: b.color,
            ['--blob-opacity' as string]: b.opacity ?? 0.5,
            animationDelay: b.delay ? `${b.delay}s` : undefined,
          }}
        />
      ))}
    </div>
  )
}

/** "+" dot-grid background motif (decorative). */
export function PlusGrid({
  tone = 'dark',
  className,
}: {
  tone?: 'dark' | 'light'
  className?: string
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 -z-10',
        tone === 'dark' ? 'plus-grid' : 'plus-grid-light',
        className,
      )}
    />
  )
}
