'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, LoaderCircle } from 'lucide-react'
import { type FormEvent, type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import {
  type DefaultValues,
  type FieldValues,
  type Path,
  useForm,
  type UseFormReturn,
} from 'react-hook-form'
import type { z } from 'zod'

import { WhatsAppButton } from '@/components/blocks/whatsapp-button'
import { Button } from '@/components/ui/button'
import { track } from '@/lib/analytics'
import { submitForm } from '@/lib/forms/actions'
import type { FormError, FormResult } from '@/lib/forms/types'
import { cn } from '@/lib/utils'

import { type CodeLabels, CodeStep } from './code-step'
import type { FieldLabels } from './fields'
import { Turnstile } from './turnstile'

/**
 * The shared form shell: react-hook-form + Zod (the same schema the server checks), honeypot,
 * fill-time stamp, Turnstile, error banner, thank-you state with WhatsApp, analytics events.
 * Forms supply their fields as children.
 */

export type KitLabels = FieldLabels & {
  send: string
  sending: string
  formErrors: Record<FormError, string>
  thanksTitle: string
  thanksText: string
  whatsapp: string
  /** Label of the hidden honeypot field (read by bots, hidden from people and screen readers). */
  honeypot: string
  code: CodeLabels
}

type Props<S extends z.ZodType<FieldValues, FieldValues>> = {
  formId: string
  schema: S
  defaultValues: DefaultValues<z.input<S>>
  locale: string
  labels: KitLabels
  /** wa.me link for the thank-you state and the error banner. */
  whatsappHref: string
  submitLabel?: string
  className?: string
  children: (form: UseFormReturn<z.input<S>, unknown, z.output<S>>) => ReactNode
}

export function FormKit<S extends z.ZodType<FieldValues, FieldValues>>({
  formId,
  schema,
  defaultValues,
  locale,
  labels,
  whatsappHref,
  submitLabel,
  className,
  children,
}: Props<S>) {
  const form = useForm<z.input<S>, unknown, z.output<S>>({
    resolver: zodResolver(schema as never) as never,
    defaultValues,
    mode: 'onTouched',
  })
  const startedAt = useRef(0)
  const honeypot = useRef<HTMLInputElement>(null)
  const [token, setToken] = useState<string | null>(null)
  const [turnstileKey, setTurnstileKey] = useState(0)
  const [error, setError] = useState<FormError | null>(null)
  const [done, setDone] = useState(false)
  const [pending, setPending] = useState<{
    token: string
    email: string
    resendAfterSeconds: number
  } | null>(null)
  const banner = useRef<HTMLDivElement>(null)
  const thanks = useRef<HTMLDivElement>(null)

  useEffect(() => {
    startedAt.current = Date.now()
  }, [])
  useEffect(() => {
    if (error) banner.current?.focus()
  }, [error])
  useEffect(() => {
    if (done) thanks.current?.focus()
  }, [done])

  const onToken = useCallback((t: string | null) => setToken(t), [])

  const handle = (result: FormResult) => {
    // Turnstile tokens are single use: get a fresh one for the next attempt.
    setToken(null)
    setTurnstileKey((k) => k + 1)
    if (result.status === 'done') {
      setDone(true)
      track('lead_submit', { form: formId, locale })
      return
    }
    if (result.status === 'code') {
      setPending(result)
      track('lead_code_sent', { form: formId, locale })
      return
    }
    if (result.fieldErrors) {
      for (const [name, key] of Object.entries(result.fieldErrors)) {
        form.setError(name as Path<z.input<S>>, { message: key })
      }
    }
    setError(result.error)
    track('lead_error', { form: formId, error: result.error })
  }

  const send = async () => {
    setError(null)
    try {
      const result = await submitForm(
        formId,
        form.getValues(),
        { honeypot: honeypot.current?.value, startedAt: startedAt.current, turnstileToken: token },
        { locale, path: window.location.pathname + window.location.search },
      )
      handle(result)
    } catch {
      handle({ status: 'error', error: 'server' })
    }
  }
  const onSubmit = (e: FormEvent<HTMLFormElement>) => form.handleSubmit(send)(e)

  if (done) {
    return (
      <div
        ref={thanks}
        tabIndex={-1}
        role="status"
        className="rounded-3xl border border-green-600/30 bg-green-50 p-8 text-center outline-none"
        data-form-state="done"
      >
        <CheckCircle2 aria-hidden className="mx-auto size-12 text-green-600" />
        <h3 className="mt-4 text-2xl font-semibold text-forest-950">{labels.thanksTitle}</h3>
        <p className="mx-auto mt-2 max-w-md text-slate-600">{labels.thanksText}</p>
        <WhatsAppButton href={whatsappHref} label={labels.whatsapp} size="md" className="mt-6" />
      </div>
    )
  }

  const codeStep = pending ? (
    <CodeStep
      key={pending.token}
      {...pending}
      locale={locale}
      formId={formId}
      labels={labels.code}
      onDone={() => {
        setPending(null)
        setDone(true)
        track('lead_submit', { form: formId, locale })
      }}
      onCancelled={() => {
        setPending(null)
        setError('code-cancelled')
      }}
      onChangeEmail={() => {
        setPending(null)
        setTimeout(() => form.setFocus('email' as Path<z.input<S>>), 0)
      }}
    />
  ) : null

  const submitting = form.formState.isSubmitting
  return (
    <>
      {codeStep}
      <form
        noValidate
        onSubmit={onSubmit}
        hidden={Boolean(pending)}
        className={cn('space-y-5', className)}
        data-form={formId}
      >
        {error ? (
          <div
            ref={banner}
            tabIndex={-1}
            role="alert"
            className="rounded-2xl border border-red-600/30 bg-red-50 p-4 text-sm text-red-800 outline-none"
          >
            {labels.formErrors[error]}{' '}
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline"
            >
              {labels.whatsapp}
            </a>
          </div>
        ) : null}

        {children(form)}

        {/* Honeypot: off-screen and out of the tab order; people never fill it in. */}
        <div aria-hidden className="absolute -start-[9999px] h-px w-px overflow-hidden">
          <label>
            {labels.honeypot}
            <input
              ref={honeypot}
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              defaultValue=""
            />
          </label>
        </div>

        <Turnstile key={turnstileKey} locale={locale} action={formId} onToken={onToken} />

        <Button
          type="submit"
          variant="solid"
          size="lg"
          disabled={submitting}
          className="w-full sm:w-auto"
        >
          {submitting ? <LoaderCircle aria-hidden className="animate-spin" /> : null}
          {submitting ? labels.sending : (submitLabel ?? labels.send)}
        </Button>
      </form>
    </>
  )
}
