'use client'

import type { ComponentProps, ReactNode } from 'react'
import { useId } from 'react'
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form'

import type { ErrorKey } from '@/lib/forms/fields'
import { DEFAULT_DIAL } from '@/lib/forms/phone'
import { cn } from '@/lib/utils'

/**
 * Inputs for the shared form kit. They read errors from react-hook-form, where each message is an
 * error key (src/lib/forms/fields.ts) translated through `errors`.
 */

export type FieldLabels = {
  errors: Record<ErrorKey, string>
  optional: string
}

export const inputClass =
  'block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-forest-950 shadow-xs transition placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none aria-[invalid=true]:border-red-600'

type Base<T extends FieldValues> = {
  form: UseFormReturn<T>
  name: Path<T>
  label: string
  labels: FieldLabels
  required?: boolean
  hint?: string
  className?: string
}

function errorText<T extends FieldValues>(
  form: UseFormReturn<T>,
  name: Path<T>,
  labels: FieldLabels,
) {
  const err = form.formState.errors[name]
  const key = typeof err?.message === 'string' ? (err.message as ErrorKey) : null
  return key ? (labels.errors[key] ?? labels.errors.required) : null
}

function Wrapper({
  id,
  label,
  required,
  optional,
  error,
  hint,
  className,
  children,
}: {
  id: string
  label: string
  required?: boolean
  optional: string
  error: string | null
  hint?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={id} className="block text-sm font-semibold text-forest-900">
        {label}
        {required ? (
          <span aria-hidden className="ms-0.5 text-red-700">
            *
          </span>
        ) : (
          <span className="ms-1.5 font-normal text-slate-500">({optional})</span>
        )}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-sm text-slate-500">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-sm font-medium text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function TextField<T extends FieldValues>({
  form,
  name,
  label,
  labels,
  required,
  hint,
  className,
  ...input
}: Base<T> & Omit<ComponentProps<'input'>, 'name' | 'form'>) {
  const id = useId()
  const error = errorText(form, name, labels)
  return (
    <Wrapper {...{ id, label, required, error, hint, className }} optional={labels.optional}>
      <input
        id={id}
        className={inputClass}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        {...input}
        {...form.register(name)}
      />
    </Wrapper>
  )
}

export function TextareaField<T extends FieldValues>({
  form,
  name,
  label,
  labels,
  required,
  hint,
  className,
  ...input
}: Base<T> & Omit<ComponentProps<'textarea'>, 'name' | 'form'>) {
  const id = useId()
  const error = errorText(form, name, labels)
  return (
    <Wrapper {...{ id, label, required, error, hint, className }} optional={labels.optional}>
      <textarea
        id={id}
        rows={5}
        className={cn(inputClass, 'min-h-32 resize-y')}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        {...input}
        {...form.register(name)}
      />
    </Wrapper>
  )
}

export function SelectField<T extends FieldValues>({
  form,
  name,
  label,
  labels,
  required,
  hint,
  className,
  options,
}: Base<T> & { options: { value: string; label: string }[] }) {
  const id = useId()
  const error = errorText(form, name, labels)
  return (
    <Wrapper {...{ id, label, required, error, hint, className }} optional={labels.optional}>
      <select
        id={id}
        className={cn(inputClass, 'appearance-auto')}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        {...form.register(name)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Wrapper>
  )
}

/**
 * Phone number, Egyptian by default (+20 shown in front). The server stores it in international
 * format; a number typed with its own +code (a client abroad) is accepted as is.
 */
export function PhoneField<T extends FieldValues>({
  form,
  name,
  label,
  labels,
  required,
  hint,
  className,
}: Base<T>) {
  const id = useId()
  const error = errorText(form, name, labels)
  return (
    <Wrapper {...{ id, label, required, error, hint, className }} optional={labels.optional}>
      <div dir="ltr" className="relative">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-4 text-base text-slate-500"
        >
          {DEFAULT_DIAL}
        </span>
        <input
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          className={cn(inputClass, 'ps-14')}
          aria-invalid={error ? true : undefined}
          aria-required={required || undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          {...form.register(name)}
        />
      </div>
    </Wrapper>
  )
}
