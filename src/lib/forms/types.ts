import type { Payload } from 'payload'
import type { z } from 'zod'

import type { Lead } from '@/payload-types'

import type { ErrorKey } from './fields'
import type { Limit } from './rate-limit'

export type FormLocale = 'en' | 'ar'

/** What the server knows about a submission besides the fields. */
export type SubmissionMeta = {
  locale: FormLocale
  pageUrl: string
  /** Visitor IP (rate limits only; not stored on the lead). */
  ip: string | null
  /** Country from Cloudflare's CF-IPCountry, when behind Cloudflare. */
  ipCountry: string | null
  emailVerified: boolean
}

export type LeadData = Omit<
  Lead,
  'id' | 'createdAt' | 'updatedAt' | 'status' | 'notification' | 'odooLeadId' | 'notes'
>

export type Notification = {
  subject: string
  title: string
  rows: [string, string | null | undefined][]
  message?: { label: string; text: string }
}

export type AutoReply = { subject: string; title: string; paragraphs: string[] }

/**
 * One form, defined once: its schema (browser and server), how it becomes a lead, who is told and
 * what they get. Every public form goes through src/lib/forms/submit.ts with one of these.
 */
export type FormDefinition<S extends z.ZodType = z.ZodType> = {
  id: string
  schema: S
  /** Hits allowed per visitor IP; defaults in submit.ts. */
  limits?: (ip: string) => Limit[]
  /** Where the email address to verify is (forms with codes). */
  emailOf: (data: z.output<S>) => string
  toLead: (data: z.output<S>, meta: SubmissionMeta, payload: Payload) => LeadData | Promise<LeadData>
  /** Verified recipient addresses for this submission; empty means FALLBACK_NOTIFY_EMAIL. */
  recipients: (payload: Payload, data: z.output<S>) => Promise<string[]>
  notification: (
    data: z.output<S>,
    meta: SubmissionMeta,
    leadId: number,
    payload: Payload,
  ) => Notification | Promise<Notification>
  /**
   * What the browser gets back once the lead is saved (e.g. the quiz report). Only what the
   * visitor may see: it reaches their browser.
   */
  result?: (data: z.output<S>, leadId: number) => Record<string, unknown>
  /** Optional "we received your message" email to the visitor, in their language. */
  autoReply?: (
    payload: Payload,
    data: z.output<S>,
    meta: SubmissionMeta,
  ) => Promise<AutoReply | null> | AutoReply | null
}

export type FieldErrors = Record<string, ErrorKey>

export type GuardInput = {
  /** Hidden honeypot field; humans leave it empty. */
  honeypot?: string
  /** When the visitor started the form (ms since epoch, from the browser). */
  startedAt?: number
  turnstileToken?: string | null
}

export type FormError =
  | 'invalid'
  | 'too-fast'
  | 'rate-limited'
  | 'turnstile'
  | 'server'
  | 'wrong-code'
  | 'code-expired'
  | 'code-cancelled'
  | 'too-soon'

export type FormResult =
  /** Completed. `leadId` is the saved lead's number (absent when a bot was silently dropped). */
  | { status: 'done'; leadId?: number; data?: Record<string, unknown> }
  /** A code was emailed: the browser shows the code step for this token. */
  | { status: 'code'; token: string; email: string; resendAfterSeconds: number }
  | {
      status: 'error'
      error: FormError
      fieldErrors?: FieldErrors
      retryAfterSeconds?: number
      triesLeft?: number
    }

/** What a form submission keeps while it waits for its email code. */
export type PendingSubmission = {
  data: unknown
  meta: Pick<SubmissionMeta, 'locale' | 'pageUrl' | 'ipCountry'>
}
