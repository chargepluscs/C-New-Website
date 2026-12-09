'use server'

import { getPayloadClient } from '@/lib/cms'

import { requestContext } from './context'
import { formLimits, guardSubmission } from './protect'
import { getForm } from './registry'
import { completeSubmission, fieldErrors } from './submit'
import type { FormResult, GuardInput } from './types'

/**
 * Server action behind every public form. The browser has already checked the fields with the
 * same schema; this checks them again, plus honeypot, fill time, rate limits and Turnstile.
 */
export async function submitForm(
  formId: string,
  values: unknown,
  guard: GuardInput,
  page: { locale?: string; path?: string },
): Promise<FormResult> {
  const def = getForm(formId)
  if (!def) return { status: 'error', error: 'server' }
  const payload = await getPayloadClient()
  const ctx = await requestContext(page)
  const ip = ctx.ip ?? 'unknown'

  try {
    const g = await guardSubmission(payload, {
      guard,
      ip: ctx.ip,
      limits: def.limits?.(ip) ?? formLimits(formId, ip),
    })
    if (!g.ok) return g.silent ? { status: 'done' } : { status: 'error', error: g.error, retryAfterSeconds: g.retryAfterSeconds }

    const parsed = def.schema.safeParse(values)
    if (!parsed.success) return { status: 'error', error: 'invalid', fieldErrors: fieldErrors(parsed.error) }

    await completeSubmission(payload, def, parsed.data, { ...ctx, emailVerified: false })
    return { status: 'done' }
  } catch (err) {
    payload.logger.error({ err }, `form ${formId} failed`)
    return { status: 'error', error: 'server' }
  }
}
