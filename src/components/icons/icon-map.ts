import {
  Boxes,
  Building2,
  Cctv,
  Factory,
  HardHat,
  Headset,
  LifeBuoy,
  type LucideIcon,
  Network,
  PhoneCall,
  ServerCog,
  ShieldCheck,
  ShieldHalf,
  Stethoscope,
  Wrench,
} from 'lucide-react'

/**
 * Icons referenced by name from content data (and, in Phase 2, from a CMS select field).
 * Only icons listed here end up in the bundle.
 */
export const iconMap = {
  boxes: Boxes,
  building: Building2,
  cctv: Cctv,
  factory: Factory,
  hardHat: HardHat,
  headset: Headset,
  lifeBuoy: LifeBuoy,
  medical: Stethoscope,
  network: Network,
  phone: PhoneCall,
  server: ServerCog,
  shield: ShieldHalf,
  shieldCheck: ShieldCheck,
  wrench: Wrench,
} satisfies Record<string, LucideIcon>

export type IconName = keyof typeof iconMap
