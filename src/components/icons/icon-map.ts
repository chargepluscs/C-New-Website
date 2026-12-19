import {
  Award,
  Boxes,
  Code2,
  Globe,
  Puzzle,
  Smartphone,
  ClipboardCheck,
  FileSpreadsheet,
  Gauge,
  Languages,
  LockKeyhole,
  RefreshCw,
  Ticket,
  Wallet,
  Building2,
  Cctv,
  Clock,
  Cloud,
  Factory,
  HardHat,
  Headset,
  Laptop,
  LifeBuoy,
  type LucideIcon,
  Network,
  PhoneCall,
  ServerCog,
  ShieldCheck,
  ShieldHalf,
  Stethoscope,
  Target,
  Users,
  Wrench,
} from 'lucide-react'

import type { IconName } from './icon-names'

export type { IconName } from './icon-names'

/**
 * Icons referenced by name from CMS select fields (names in icon-names.ts).
 * Only icons listed here end up in the bundle.
 */
export const iconMap: Record<IconName, LucideIcon> = {
  boxes: Boxes,
  globe: Globe,
  smartphone: Smartphone,
  code: Code2,
  puzzle: Puzzle,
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
  laptop: Laptop,
  cloud: Cloud,
  users: Users,
  award: Award,
  clock: Clock,
  target: Target,
  gauge: Gauge,
  ticket: Ticket,
  clipboardCheck: ClipboardCheck,
  wallet: Wallet,
  refresh: RefreshCw,
  languages: Languages,
  lock: LockKeyhole,
  fileSpreadsheet: FileSpreadsheet,
}

/** Lookup that tolerates unknown / empty names coming from the CMS. */
export const iconFor = (name?: string | null): LucideIcon =>
  (name && iconMap[name as IconName]) || Boxes
