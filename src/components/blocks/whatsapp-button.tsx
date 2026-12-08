import { ArrowUpRight } from 'lucide-react'

import { WhatsAppIcon } from '@/components/icons/social'
import { ButtonAnchor } from '@/components/ui/button'

/** Primary WhatsApp pill (opens in a new tab). */
export function WhatsAppButton({
  href,
  label,
  size = 'lg',
  className,
}: {
  href: string
  label: string
  size?: 'md' | 'lg'
  className?: string
}) {
  return (
    <ButtonAnchor href={href} variant="whatsapp" size={size} className={className}>
      <WhatsAppIcon />
      {label}
      <ArrowUpRight aria-hidden className="rtl:-scale-x-100" />
    </ButtonAnchor>
  )
}
