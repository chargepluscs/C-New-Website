import { createElement, type ComponentProps } from 'react'
import type { LucideIcon } from 'lucide-react'

import { iconFor } from './icon-map'

/** Renders a CMS-chosen icon by name (falls back to a neutral icon). */
export function DynamicIcon({
  name,
  ...props
}: { name?: string | null } & ComponentProps<LucideIcon>) {
  return createElement(iconFor(name), props)
}
