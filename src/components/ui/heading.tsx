import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

import { PlusMark } from '../brand/plus-mark'

type Tone = 'dark' | 'light'

/** Small pill label above a heading, with the "+" motif as its bullet. */
export function Eyebrow({
  children,
  tone = 'light',
  className,
}: {
  children: ReactNode
  tone?: Tone
  className?: string
}) {
  return (
    <p
      className={cn(
        'mb-5 inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold tracking-[0.14em] uppercase rtl:tracking-normal',
        tone === 'dark'
          ? 'border border-green-400/25 bg-green-400/10 text-green-400'
          : 'border border-green-600/20 bg-mint-50 text-green-700',
        className,
      )}
    >
      <PlusMark className="size-3" />
      {children}
    </p>
  )
}

type HeadingProps = {
  as?: 'h1' | 'h2' | 'h3'
  /** Heavy, uppercase part (Latin). */
  lead: ReactNode
  /** Editorial accent: Instrument Serif italic in EN; lighter weight in green in AR (no italic in Arabic). */
  accent?: ReactNode
  /** Put the accent on its own line. */
  accentBreak?: boolean
  tone?: Tone
  size?: 'md' | 'lg' | 'xl'
  align?: 'start' | 'center'
  className?: string
}

const sizes = {
  md: 'text-3xl sm:text-4xl lg:text-5xl',
  lg: 'text-4xl sm:text-5xl lg:text-6xl',
  xl: 'text-5xl sm:text-7xl lg:text-8xl',
}

/**
 * Editorial heading (Net at Work style): heavy uppercase + a serif-italic accent.
 * The accent styling is language aware via the `ltr:`/`rtl:` variants.
 */
export function Heading({
  as: Tag = 'h2',
  lead,
  accent,
  accentBreak,
  tone = 'light',
  size = 'md',
  align = 'start',
  className,
}: HeadingProps) {
  return (
    <Tag
      className={cn(
        'font-extrabold tracking-tight text-balance uppercase leading-[1.02] rtl:font-bold rtl:tracking-normal',
        tone === 'dark' ? 'text-white' : 'text-forest-900',
        sizes[size],
        align === 'center' && 'mx-auto text-center',
        className,
      )}
    >
      {lead}
      {accent ? (
        <>
          {accentBreak ? <br /> : ' '}
          <Accent tone={tone}>{accent}</Accent>
        </>
      ) : null}
    </Tag>
  )
}

export function Accent({
  children,
  tone = 'light',
  className,
}: {
  children: ReactNode
  tone?: Tone
  className?: string
}) {
  return (
    <span
      className={cn(
        'normal-case ltr:font-serif ltr:font-normal ltr:italic ltr:tracking-normal rtl:font-normal',
        tone === 'dark' ? 'text-green-400' : 'text-green-600',
        className,
      )}
    >
      {children}
    </span>
  )
}

/** Intro paragraph under a section heading. */
export function Lede({
  children,
  tone = 'light',
  className,
}: {
  children: ReactNode
  tone?: Tone
  className?: string
}) {
  return (
    <p
      className={cn(
        'mt-5 max-w-2xl text-lg text-pretty',
        tone === 'dark' ? 'text-white/70' : 'text-slate-600',
        className,
      )}
    >
      {children}
    </p>
  )
}

/** Eyebrow + heading + lede, the standard section header. */
export function SectionHeader({
  eyebrow,
  lead,
  accent,
  lede,
  tone = 'light',
  align = 'start',
  action,
  className,
}: {
  eyebrow?: ReactNode
  lead: ReactNode
  accent?: ReactNode
  lede?: ReactNode
  tone?: Tone
  align?: 'start' | 'center'
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'mb-12 sm:mb-16',
        align === 'center'
          ? 'mx-auto max-w-3xl text-center'
          : 'flex flex-wrap items-end justify-between gap-6',
        className,
      )}
    >
      <div className={align === 'center' ? '' : 'max-w-3xl'}>
        {eyebrow ? <Eyebrow tone={tone}>{eyebrow}</Eyebrow> : null}
        <Heading lead={lead} accent={accent} tone={tone} align={align} />
        {lede ? (
          <Lede tone={tone} className={align === 'center' ? 'mx-auto' : ''}>
            {lede}
          </Lede>
        ) : null}
      </div>
      {action}
    </div>
  )
}
