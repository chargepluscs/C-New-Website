'use client'

import { useConfig, useFormFields, useLocale } from '@payloadcms/ui'
import { useEffect, useState } from 'react'

type Def = {
  key: string
  label: string
  unit?: string | null
  type?: string
  required?: boolean | null
  options?: { value: string }[] | null
}

/**
 * Above a product's specs: which specs its category asks for (the parent category's too), so the
 * editor knows what saving will add and which ones are required.
 */
export function SpecsFromCategory() {
  const category = useFormFields(([fields]) => fields.category?.value) as number | { id: number } | null
  const id = typeof category === 'object' && category ? category.id : category
  const locale = useLocale()
  const {
    config: {
      routes: { api },
    },
  } = useConfig()
  const [state, setState] = useState<{ id: unknown; title: string; defs: Def[] } | null>(null)

  useEffect(() => {
    if (!id) return
    let alive = true
    fetch(`${api}/product-categories/${id}?depth=1&locale=${locale.code}`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((c) => {
        if (!alive || !c) return
        const own: Def[] = c.specTemplate ?? []
        const parent: Def[] = typeof c.parent === 'object' && c.parent ? (c.parent.specTemplate ?? []) : []
        const keys = new Set(own.map((d) => d.key))
        setState({ id, title: c.fullTitle ?? c.title, defs: [...parent.filter((d) => !keys.has(d.key)), ...own] })
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [id, api, locale.code])

  if (!id || !state || state.id !== id) return null
  const box = { margin: '0 0 12px', color: 'var(--theme-elevation-600)', fontSize: 13 }
  if (!state.defs.length) {
    return <p style={box}>{state.title} has no spec template. Add your own specs below.</p>
  }
  return (
    <p style={box}>
      {state.title} specs (added below on save):{' '}
      {state.defs.map((d, i) => (
        <span key={d.key}>
          {i ? ', ' : ''}
          {d.label}
          {d.unit ? ` (${d.unit})` : ''}
          {d.type === 'boolean' ? ' (yes / no)' : ''}
          {d.type === 'choice' && d.options?.length ? ` (${d.options.map((o) => o.value).join(' / ')})` : ''}
          {d.required ? <strong> *</strong> : null}
        </span>
      ))}
      . <strong>*</strong> required.
    </p>
  )
}
