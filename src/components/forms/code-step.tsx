'use client'

import { LoaderCircle, MailCheck } from 'lucide-react'
import { type FormEvent, useCallback, useEffect, useId, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { resendFormCode, verifyFormCode } from '@/lib/forms/actions'
import type { FormResult } from '@/lib/forms/types'

import { inputClass } from './fields'
import { Turnstile } from './turnstile'

export type CodeLabels = {
  title: string
  /** "{email}" is replaced with the address. */
  text: string
  label: string
  incomplete: string
  verify: string
  verifying: string
  changeEmail: string
  resend: string
  /** "{seconds}" is replaced with the countdown. */
  resendIn: string
  resent: string
  /** "{tries}" is replaced with the tries left. */
  wrong: string
  expired: string
  tooSoon: string
  rateLimited: string
  server: string
}

const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''))

/** Arabic-Indic and Persian digits to ASCII; keep digits only, at most 6. */
const digitsOnly = (s: string) =>
  s
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/\D/g, '')
    .slice(0, 6)

/**
 * "Enter the code we sent to name@…": the second step of every form with an email (§8.1 H).
 * Accepts paste, Arabic-Indic digits and the phone's one-time-code autofill.
 */
export function CodeStep({
  token,
  email,
  resendAfterSeconds,
  locale,
  formId,
  labels,
  onDone,
  onCancelled,
  onChangeEmail,
}: {
  token: string
  email: string
  resendAfterSeconds: number
  locale: string
  formId: string
  labels: CodeLabels
  onDone: (result: Extract<FormResult, { status: 'done' }>) => void
  /** The code was cancelled (too many wrong tries): back to the form. */
  onCancelled: () => void
  onChangeEmail: () => void
}) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  // Mounted fresh for each code (keyed by token), so the countdown starts here.
  const [resendAt, setResendAt] = useState(() => Date.now() + resendAfterSeconds * 1000)
  const [now, setNow] = useState(() => Date.now())
  const [turnstile, setTurnstile] = useState<string | null>(null)
  const [turnstileKey, setTurnstileKey] = useState(0)

  useEffect(() => {
    input.current?.focus()
  }, [])

  useEffect(() => {
    if (resendAt <= now) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [resendAt, now])

  const onToken = useCallback((t: string | null) => setTurnstile(t), [])
  const wait = Math.max(0, Math.ceil((resendAt - now) / 1000))

  const errorText = (r: Extract<FormResult, { status: 'error' }>) => {
    switch (r.error) {
      case 'wrong-code':
        return fill(labels.wrong, { tries: r.triesLeft ?? 0 })
      case 'code-expired':
        return labels.expired
      case 'too-soon':
        return fill(labels.tooSoon, { seconds: r.retryAfterSeconds ?? 60 })
      case 'rate-limited':
        return labels.rateLimited
      default:
        return labels.server
    }
  }

  const verify = async (e: FormEvent) => {
    e.preventDefault()
    if (code.length !== 6) {
      setMessage({ ok: false, text: labels.incomplete })
      input.current?.focus()
      return
    }
    setBusy(true)
    setMessage(null)
    try {
      const r = await verifyFormCode(token, code)
      if (r.status === 'done') return onDone(r)
      if (r.status === 'error' && r.error === 'code-cancelled') return onCancelled()
      if (r.status === 'error') {
        setMessage({ ok: false, text: errorText(r) })
        setCode('')
        input.current?.focus()
      }
    } catch {
      setMessage({ ok: false, text: labels.server })
    } finally {
      setBusy(false)
    }
  }

  const resend = async () => {
    setBusy(true)
    setMessage(null)
    try {
      const r = await resendFormCode(token, { turnstileToken: turnstile })
      setTurnstile(null)
      setTurnstileKey((k) => k + 1)
      if (r.status === 'code') {
        setResendAt(Date.now() + r.resendAfterSeconds * 1000)
        setNow(Date.now())
        setCode('')
        setMessage({ ok: true, text: labels.resent })
        input.current?.focus()
      } else if (r.status === 'error' && r.error === 'code-cancelled') {
        onCancelled()
      } else if (r.status === 'error') {
        setMessage({ ok: false, text: errorText(r) })
      }
    } catch {
      setMessage({ ok: false, text: labels.server })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form noValidate onSubmit={verify} className="space-y-5" data-form-state="code">
      <div className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-green-50 text-green-700">
          <MailCheck aria-hidden className="size-6" />
        </span>
        <div>
          <h3 className="text-xl font-semibold text-forest-950">{labels.title}</h3>
          <p className="mt-1 text-slate-600">
            {labels.text.split('{email}')[0]}
            <bdi dir="ltr" className="font-semibold text-forest-900">
              {email}
            </bdi>
            {labels.text.split('{email}')[1] ?? ''}{' '}
            <button
              type="button"
              onClick={onChangeEmail}
              className="font-semibold text-green-700 underline underline-offset-4"
            >
              {labels.changeEmail}
            </button>
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor={id} className="block text-sm font-semibold text-forest-900">
          {labels.label}
        </label>
        <input
          ref={input}
          id={id}
          name="code"
          dir="ltr"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={20}
          value={code}
          onChange={(e) => setCode(digitsOnly(e.target.value))}
          className={`${inputClass} max-w-56 text-center font-mono text-2xl tracking-[0.5em]`}
          aria-describedby={message ? `${id}-msg` : undefined}
          aria-invalid={message && !message.ok ? true : undefined}
        />
        {message ? (
          <p
            id={`${id}-msg`}
            role={message.ok ? 'status' : 'alert'}
            className={message.ok ? 'text-sm text-green-700' : 'text-sm font-medium text-red-700'}
          >
            {message.text}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" variant="solid" size="lg" disabled={busy}>
          {busy ? <LoaderCircle aria-hidden className="animate-spin" /> : null}
          {busy ? labels.verifying : labels.verify}
        </Button>
        <button
          type="button"
          onClick={resend}
          disabled={busy || wait > 0}
          className="text-sm font-semibold text-green-700 underline underline-offset-4 disabled:text-slate-400 disabled:no-underline"
        >
          {wait > 0 ? fill(labels.resendIn, { seconds: wait }) : labels.resend}
        </button>
      </div>
      {wait === 0 ? (
        <Turnstile
          key={turnstileKey}
          locale={locale}
          action={`${formId}-resend`}
          onToken={onToken}
        />
      ) : null}
    </form>
  )
}
