import { toAsciiDigits } from '@/lib/forms/phone'
import type { Product, ProductCategory } from '@/payload-types'

/**
 * Spec templates (§8.1 E): each category lists the specs its products must have. A subcategory
 * uses its parent's template plus its own (its own wins for the same key). Shared by the admin
 * hooks (filling and checking rows) and the site (labels, units, filters).
 */

export type SpecType = 'text' | 'number' | 'boolean' | 'choice'

export type SpecDef = {
  key: string
  label: string
  unit?: string | null
  type: SpecType
  required?: boolean | null
  filterable?: boolean | null
  options?: { value: string; label: string }[] | null
}

type CategoryLike = Pick<ProductCategory, 'specTemplate'> & {
  parent?: number | Pick<ProductCategory, 'specTemplate'> | null
}

const defsOf = (c: Pick<ProductCategory, 'specTemplate'> | null | undefined): SpecDef[] =>
  (c?.specTemplate ?? []).map((s) => ({
    key: s.key,
    label: s.label,
    unit: s.unit,
    type: (s.type ?? 'text') as SpecType,
    required: s.required,
    filterable: s.filterable,
    options: s.options?.map((o) => ({ value: o.value, label: o.label })) ?? null,
  }))

/** Parent's specs, then the category's own (same key: the category's own definition). */
export function effectiveTemplate(category: CategoryLike | null | undefined): SpecDef[] {
  if (!category) return []
  const parent = category.parent && typeof category.parent === 'object' ? category.parent : null
  const own = defsOf(category)
  const ownKeys = new Set(own.map((d) => d.key))
  return [...defsOf(parent).filter((d) => !ownKeys.has(d.key)), ...own]
}

const YES = ['yes', 'y', 'true', '1', 'نعم']
const NO = ['no', 'n', 'false', '0', 'لا']

/**
 * A value in the form stored for its type (numbers with ASCII digits, yes/no, a choice's value),
 * or an error message for the admin.
 */
export function normalizeSpecValue(def: SpecDef, raw: string): { value: string } | { error: string } {
  const v = toAsciiDigits(String(raw ?? '')).trim()
  if (!v) return { value: '' }
  switch (def.type) {
    case 'number': {
      const n = v.replace(/[\s,]/g, '').replace('٫', '.')
      return /^-?\d+(\.\d+)?$/.test(n) ? { value: n } : { error: `"${def.label}" must be a number` }
    }
    case 'boolean': {
      const l = v.toLowerCase()
      if (YES.includes(l)) return { value: 'yes' }
      if (NO.includes(l)) return { value: 'no' }
      return { error: `"${def.label}" must be yes or no` }
    }
    case 'choice': {
      const l = v.toLowerCase()
      const opt = def.options?.find((o) => o.value.toLowerCase() === l || o.label.toLowerCase() === l)
      return opt
        ? { value: opt.value }
        : { error: `"${def.label}" must be one of: ${(def.options ?? []).map((o) => o.label).join(', ')}` }
    }
    default:
      return { value: v.length > 200 ? v.slice(0, 200) : v }
  }
}

type SpecRow = NonNullable<Product['specs']>[number]

/**
 * The product's rows for this template: one per template spec, in template order (existing values
 * kept by key), then the product's own extra rows. Keyed rows from another category are dropped
 * when empty and kept as extra rows when they have a value.
 */
export function fillSpecRows(template: SpecDef[], rows: SpecRow[] | null | undefined): SpecRow[] {
  const current = rows ?? []
  const byKey = new Map(current.filter((r) => r.key).map((r) => [r.key!, r]))
  const keys = new Set(template.map((d) => d.key))
  const templated = template.map((d) => {
    const row = byKey.get(d.key)
    return { ...(row ?? {}), key: d.key, label: d.label, value: row?.value ?? '' } as SpecRow
  })
  const extra = current
    .filter((r) => !r.key || !keys.has(r.key))
    .filter((r) => (r.value ?? '').trim() !== '')
    .map((r) => ({ ...r, key: null }) as SpecRow)
  return [...templated, ...extra]
}

export type SpecLabels = { yes: string; no: string }

/** A spec row as shown on the site: the template's label, unit and option labels. */
export function displaySpec(
  row: SpecRow,
  template: SpecDef[],
  labels: SpecLabels,
): { label: string; value: string } | null {
  const value = (row.value ?? '').trim()
  if (!value) return null
  const def = row.key ? template.find((d) => d.key === row.key) : undefined
  if (!def) return { label: row.label ?? '', value }
  let shown = value
  if (def.type === 'boolean') shown = value === 'yes' ? labels.yes : value === 'no' ? labels.no : value
  if (def.type === 'choice') shown = def.options?.find((o) => o.value === value)?.label ?? value
  if (def.unit && def.type === 'number') shown = `${value} ${def.unit}`
  return { label: def.label, value: shown }
}
