'use client'

import { ClipboardList, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Button, type ButtonVariantProps } from '@/components/ui/button'
import { type ServiceRequestInput, serviceRequestSchema } from '@/lib/forms/schemas/service-request'
import { cn } from '@/lib/utils'

import { PhoneField, TextareaField, TextField } from './fields'
import { FormKit, type KitLabels } from './form-kit'

/**
 * "Request this service" (§8.1 C): buttons anywhere on a service page open one shared dialog,
 * a panel on the inline-end side on desktop and a full-height sheet on mobile. The service is
 * fixed by the page and shown at the top, so it can't be lost.
 */

const OPEN_EVENT = 'cp:service-request'

export type ServiceRequestLabels = {
  button: string
  title: string
  intro: string
  serviceLabel: string
  close: string
  send: string
  fields: Record<'company' | 'name' | 'email' | 'phone' | 'note', string>
  phone: { countryLabel: string; countries: Record<'EG' | 'SA' | 'AE', string> }
}

export function ServiceRequestButton({
  label,
  variant = 'primary',
  size = 'lg',
  className,
}: {
  label: string
  className?: string
} & ButtonVariantProps) {
  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      aria-haspopup="dialog"
      data-service-request
      onClick={() => window.dispatchEvent(new CustomEvent(OPEN_EVENT))}
    >
      <ClipboardList aria-hidden />
      {label}
    </Button>
  )
}

export function ServiceRequestDialog({
  service,
  locale,
  kit,
  labels,
  whatsappHref,
}: {
  service: { slug: string; title: string }
  locale: string
  kit: KitLabels
  labels: ServiceRequestLabels
  whatsappHref: string
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  // Remount the form each time it opens after a finished request, for a clean start.
  const [round, setRound] = useState(0)
  const opener = useRef<Element | null>(null)

  useEffect(() => {
    const open = () => {
      opener.current = document.activeElement
      if (!dialog.current?.open) dialog.current?.showModal()
    }
    window.addEventListener(OPEN_EVENT, open)
    return () => window.removeEventListener(OPEN_EVENT, open)
  }, [])

  const close = () => dialog.current?.close()
  const onClose = () => {
    if (dialog.current?.querySelector('[data-form-state="done"]')) setRound((r) => r + 1)
    if (opener.current instanceof HTMLElement) opener.current.focus()
  }

  const defaults: ServiceRequestInput = {
    service: service.slug,
    company: '',
    name: '',
    email: '',
    phoneCountry: 'EG',
    phone: '',
    note: '',
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => {
        // Click on the backdrop (outside the panel) closes it.
        if (e.target === dialog.current) close()
      }}
      aria-labelledby="service-request-title"
      className={cn(
        'fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-white p-0 text-slate-700 shadow-2xl',
        'sm:ms-auto sm:me-0 sm:max-w-lg',
        'backdrop:bg-forest-950/60 backdrop:backdrop-blur-sm',
      )}
      data-service-request-dialog
    >
      <div className="flex min-h-full flex-col">
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white/95 px-6 py-5 backdrop-blur sm:px-8">
          <div>
            <h2 id="service-request-title" className="text-xl font-bold text-forest-950">
              {labels.title}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{labels.intro}</p>
          </div>
          <button
            type="button"
            onClick={close}
            className="grid size-10 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-forest-950"
          >
            <X aria-hidden className="size-5" />
            <span className="sr-only">{labels.close}</span>
          </button>
        </header>

        <div className="flex-1 px-6 py-6 sm:px-8">
          <p className="mb-6 rounded-2xl border border-green-600/20 bg-mint-50 px-4 py-3 text-sm">
            <span className="text-slate-500">{labels.serviceLabel}: </span>
            <strong className="text-forest-900" data-service-request-service>
              {service.title}
            </strong>
          </p>
          <FormKit
            key={round}
            formId="service-request"
            schema={serviceRequestSchema}
            defaultValues={defaults}
            locale={locale}
            labels={kit}
            whatsappHref={whatsappHref}
            submitLabel={labels.send}
          >
            {(form) => (
              <div className="space-y-5">
                <input type="hidden" {...form.register('service')} />
                <TextField
                  form={form}
                  name="company"
                  label={labels.fields.company}
                  labels={kit}
                  required
                  autoComplete="organization"
                />
                <TextField
                  form={form}
                  name="email"
                  type="email"
                  dir="ltr"
                  label={labels.fields.email}
                  labels={kit}
                  required
                  autoComplete="email"
                  inputMode="email"
                />
                <PhoneField
                  form={form}
                  name="phone"
                  countryName="phoneCountry"
                  label={labels.fields.phone}
                  labels={kit}
                  required
                  {...labels.phone}
                />
                <TextField form={form} name="name" label={labels.fields.name} labels={kit} autoComplete="name" />
                <TextareaField
                  form={form}
                  name="note"
                  label={labels.fields.note}
                  labels={kit}
                  rows={3}
                  maxLength={1000}
                />
              </div>
            )}
          </FormKit>
        </div>
      </div>
    </dialog>
  )
}
