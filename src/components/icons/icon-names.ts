/**
 * Icon names selectable in the CMS. Kept free of React imports so the Payload config can use
 * it; `icon-map.ts` maps each name to a Lucide component (and fails to compile if one is missing).
 */
export const iconNames = [
  'boxes',
  'building',
  'cctv',
  'factory',
  'hardHat',
  'headset',
  'lifeBuoy',
  'medical',
  'network',
  'phone',
  'server',
  'shield',
  'shieldCheck',
  'wrench',
  'laptop',
  'cloud',
  'users',
  'award',
  'clock',
  'target',
  'gauge',
  'ticket',
  'clipboardCheck',
  'wallet',
  'refresh',
  'languages',
  'lock',
  'fileSpreadsheet',
  'globe',
  'smartphone',
  'code',
  'puzzle',
] as const

export type IconName = (typeof iconNames)[number]
