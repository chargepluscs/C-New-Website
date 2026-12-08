import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

import { Container } from './container'

export type SectionTone = 'dark' | 'deep' | 'light' | 'mint'

const tones: Record<SectionTone, string> = {
  dark: 'bg-forest-950 text-white',
  deep: 'bg-forest-925 text-white',
  light: 'on-light bg-white text-slate-700',
  mint: 'on-light bg-mint-50 text-slate-700',
}

export const isDarkTone = (tone: SectionTone) => tone === 'dark' || tone === 'deep'

type SectionProps = ComponentProps<'section'> & {
  tone?: SectionTone
  /** Wrap children in a Container (default true). */
  contained?: boolean
  containerClassName?: string
}

/** Page section with a background tone and consistent vertical rhythm. */
export function Section({
  tone = 'light',
  contained = true,
  className,
  containerClassName,
  children,
  ...props
}: SectionProps) {
  return (
    <section className={cn('relative isolate py-20 sm:py-28', tones[tone], className)} {...props}>
      {contained ? <Container className={containerClassName}>{children}</Container> : children}
    </section>
  )
}
