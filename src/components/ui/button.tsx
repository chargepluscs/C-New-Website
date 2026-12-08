import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'

import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'

/** Pill buttons. Colours keep AA contrast: bright greens always carry dark text. */
export const buttonVariants = cva(
  'group/btn inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-[background-color,color,border-color,box-shadow,transform] duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-[1.1em] [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        /** Primary on dark backgrounds. */
        primary: 'bg-green-400 text-forest-950 hover:bg-green-300 hover:shadow-glow',
        /** Primary on light backgrounds. */
        solid: 'bg-forest-900 text-white hover:bg-green-600',
        whatsapp:
          'bg-whatsapp text-forest-950 hover:shadow-[0_10px_40px_-10px_rgb(37_211_102/0.6)] hover:brightness-105',
        /** Outline on dark backgrounds. */
        outline:
          'border border-white/25 text-white hover:border-green-400 hover:bg-white/5 hover:text-green-400',
        /** Outline on light backgrounds. */
        'outline-dark':
          'border border-forest-900/25 text-forest-900 hover:border-green-600 hover:text-green-600',
        ghost: 'text-white/80 hover:bg-white/10 hover:text-white',
        link: 'rounded-none p-0 text-green-600 underline-offset-4 hover:underline',
      },
      size: {
        sm: 'h-9 px-4 text-sm',
        md: 'h-11 px-6 text-[0.95rem]',
        lg: 'h-13 px-7 text-base',
        icon: 'size-11',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)

export type ButtonVariantProps = VariantProps<typeof buttonVariants>

export function Button({
  className,
  variant,
  size,
  type = 'button',
  ...props
}: ComponentProps<'button'> & ButtonVariantProps) {
  return (
    <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  )
}

/** Internal (locale-aware) link styled as a button. */
export function ButtonLink({
  className,
  variant,
  size,
  ...props
}: ComponentProps<typeof Link> & ButtonVariantProps) {
  return <Link className={cn(buttonVariants({ variant, size }), className)} {...props} />
}

/** External link styled as a button; opens in a new tab. */
export function ButtonAnchor({
  className,
  variant,
  size,
  ...props
}: ComponentProps<'a'> & ButtonVariantProps) {
  return (
    <a
      target="_blank"
      rel="noopener noreferrer"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}
