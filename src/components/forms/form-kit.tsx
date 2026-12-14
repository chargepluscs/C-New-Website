'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, ArrowRight, CheckCircle2, LoaderCircle } from 'lucide-react'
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

export type DoneResult = Extract<FormResult, { status: 'done' }>

/** Multi-step forms: the fields checked before each step's Next, and the buttons' words. */
export type StepsConfig = {
  fields: string[][]
  labels: { next: string; back: string; /** "{step}" and "{total}" are filled in. */ progress: string; titles: string[] }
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
  /** Steps checked one at a time in the browser; the server action runs once, at the end. */
  steps?: StepsConfig
  /** sessionStorage key: answers survive a refresh until the form is sent. */
  persistKey?: string
  /** Values to start from (read in the browser, e.g. carried over from the quiz). */
  prefill?: () => Partial<z.input<S>> | null
  /** Analytics events (defaults: lead_* only). */
  events?: { start?: string; step?: string; submit?: string }
  /** Replaces the default thank-you state. */
  renderDone?: (result: DoneResult, values: z.output<S>) => ReactNode
  children: (form: UseFormReturn<z.input<S>, unknown, z.output<S>>, ctx: { step: number }) => ReactNode
}

const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''))

export function FormKit<S extends z.ZodType<FieldValues, FieldValues>>({
  formId,
  schema,
  defaultValues,
  locale,
  labels,
  whatsappHref,
  submitLabel,
  className,
  steps,
  persistKey,
  prefill,
  events,
  renderDone,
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
  const [done, setDone] = useState<DoneResult | null>(null)
  const [step, setStep] = useState(0)
  const started = useRef(false)
  const stepHeading = useRef<HTMLParagraphElement>(null)
  const total = steps?.fields.length ?? 1
  const last = step >= total - 1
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

  // Restore answers kept in this tab (refresh), else start from the prefill.
  useEffect(() => {
    let saved: { values?: Partial<z.input<S>>; step?: number } | null = null
    if (persistKey) {
      try {
        saved = JSON.parse(sessionStorage.getItem(persistKey) ?? 'null')
      } catch {
        saved = null
      }
    }
    const initial = saved?.values ?? prefill?.() ?? null
    if (initial) form.reset({ ...defaultValues, ...initial } as z.input<S>)
    // Read after hydration so the server HTML stays the same for everyone.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved?.step && saved.step > 0 && saved.step < total) setStep(saved.step)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep the answers (and the step) in this tab until the form is sent.
  useEffect(() => {
    if (!persistKey) return
    const save = (values: unknown) => {
      try {
        sessionStorage.setItem(persistKey, JSON.stringify({ values, step }))
      } catch {
        // Storage blocked (private mode): the form still works, just without the safety net.
      }
    }
    save(form.getValues())
    return form.subscribe({ formState: { values: true }, callback: ({ values }) => save(values) })
  }, [form, persistKey, step])

  const markStarted = () => {
    if (started.current) return
    started.current = true
    if (events?.start) track(events.start, { locale })
  }
  useEffect(() => {
    if (error) banner.current?.focus()
  }, [error])
  useEffect(() => {
    if (done) thanks.current?.focus()
  }, [done])

  const onToken = useCallback((t: string | null) => setToken(t), [])

  const finish = (result: DoneResult) => {
    setDone(result)
    track('lead_submit', { form: formId, locale })
    if (events?.submit) track(events.submit, { locale })
    if (persistKey) {
      try {
        sessionStorage.removeItem(persistKey)
      } catch {
        // ignore
      }
    }
  }

  const goTo = (next: number) => {
    setStep(next)
    if (events?.step) track(events.step, { step: next + 1, locale })
    setTimeout(() => {
      stepHeading.current?.focus()
      stepHeading.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }, 0)
  }

  const nextStep = async () => {
    markStarted()
    const fields = (steps?.fields[step] ?? []) as Path<z.input<S>>[]
    if (await form.trigger(fields, { shouldFocus: true })) return goTo(step + 1)
    // trigger() is not a submit, so in onTouched mode an untouched field would keep its error until
    // blur. That blur is usually the visitor's next click, and the error vanishing shifts the layout
    // between mousedown and mouseup, so the click misses (e.g. a radio below stays unticked). Marking
    // the step's fields touched makes them re-check as they are typed in, as after a submit.
    for (const name of fields) form.setValue(name, form.getValues(name), { shouldTouch: true })
  }

  const handle = (result: FormResult) => {
    // Turnstile tokens are single use: get a fresh one for the next attempt.
    setToken(null)
    setTurnstileKey((k) => k + 1)
    if (result.status === 'done') {
      finish(result)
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
      // Back to the first step with a field the server refused.
      if (steps) {
        const names = Object.keys(result.fieldErrors)
        const first = steps.fields.findIndex((f) => f.some((n) => names.includes(n)))
        if (first >= 0 && first !== step) setStep(first)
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
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    markStarted()
    if (!last) {
      // Enter on an earlier step moves on rather than sending.
      e.preventDefault()
      void nextStep()
      return
    }
    return form.handleSubmit(send)(e)
  }

  if (done && renderDone) {
    return (
      <div ref={thanks} tabIndex={-1} role="status" className="outline-none" data-form-state="done">
        {renderDone(done, form.getValues() as z.output<S>)}
      </div>
    )
  }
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
      onDone={(result) => {
        setPending(null)
        finish(result)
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

        {steps ? (
          <div className="space-y-3">
            <p
              ref={stepHeading}
              tabIndex={-1}
              className="text-sm font-semibold text-green-700 outline-none"
              data-form-step={step + 1}
            >
              {fill(steps.labels.progress, { step: step + 1, total })}
              <span className="text-slate-400"> · </span>
              <span className="text-forest-900">{steps.labels.titles[step]}</span>
            </p>
            <div
              className="h-1.5 overflow-hidden rounded-full bg-slate-200"
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={total}
              aria-valuenow={step + 1}
              aria-label={fill(steps.labels.progress, { step: step + 1, total })}
            >
              <div
                className="h-full rounded-full bg-green-600 transition-[width] duration-300"
                style={{ width: `${((step + 1) / total) * 100}%` }}
              />
            </div>
          </div>
        ) : null}

        <div onChange={markStarted}>{children(form, { step })}</div>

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

        {last ? <Turnstile key={turnstileKey} locale={locale} action={formId} onToken={onToken} /> : null}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
          {steps && step > 0 ? (
            <Button type="button" variant="outline-dark" size="lg" onClick={() => goTo(step - 1)} className="w-full sm:w-auto">
              <ArrowLeft aria-hidden className="rtl:-scale-x-100" />
              {steps.labels.back}
            </Button>
          ) : null}
          {last ? (
            <Button type="submit" variant="solid" size="lg" disabled={submitting} className="w-full sm:w-auto">
              {submitting ? <LoaderCircle aria-hidden className="animate-spin" /> : null}
              {submitting ? labels.sending : (submitLabel ?? labels.send)}
            </Button>
          ) : (
            <Button type="submit" variant="solid" size="lg" className="w-full sm:w-auto">
              {steps?.labels.next}
              <ArrowRight aria-hidden className="rtl:-scale-x-100" />
            </Button>
          )}
        </div>
      </form>
    </>
  )
}
