'use client'

import { useRowLabel } from '@payloadcms/ui'

/** A spec row's title in the admin: its label and value ("Memory: 16"). */
export function SpecRowLabel() {
  const { data, rowNumber } = useRowLabel<{ label?: string; value?: string; key?: string }>()
  const label = data?.label || data?.key || `Spec ${String((rowNumber ?? 0) + 1).padStart(2, '0')}`
  return <span>{data?.value ? `${label}: ${data.value}` : label}</span>
}
