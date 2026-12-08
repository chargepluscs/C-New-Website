import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

/** 4-column bento grid (2 on tablet, 1 on phones). */
export function BentoGrid({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'grid gap-4 sm:auto-rows-[minmax(13rem,auto)] sm:grid-cols-2 lg:grid-cols-4',
        className,
      )}
      {...props}
    />
  )
}

export type BentoSize = 'sm' | 'wide' | 'lg'

const sizes: Record<BentoSize, string> = {
  sm: '',
  wide: 'sm:col-span-2',
  lg: 'sm:col-span-2 lg:row-span-2',
}

export function BentoItem({
  size = 'sm',
  className,
  ...props
}: ComponentProps<'div'> & { size?: BentoSize }) {
  return <div className={cn('relative', sizes[size], className)} {...props} />
}
