'use server'

import { cookies } from 'next/headers'

import { getPayloadClient } from '@/lib/cms'

import { requestContext } from './context'
import { type CookieJar, confirmSubmission, resendSubmissionCode, startSubmission } from './flow'
import { getForm } from './registry'
import type { FormResult, GuardInput } from './types'

/**
 * Server actions behind every public form. The browser has already checked the fields with the
 * same schema; the server checks them again, plus honeypot, fill time, rate limits and Turnstile,
 * then asks for the email code (src/lib/forms/flow.ts).
 */

async function jar(): Promise<CookieJar> {
  const store = await cookies()
  return {
    get: (name) => store.get(name)?.value,
    set: (name, value, opts) => store.set(name, value, opts),
  }
}

async function safely(label: string, run: () => Promise<FormResult>): Promise<FormResult> {
  try {
    return await run()
  } catch (err) {
    const payload = await getPayloadClient()
    payload.logger.error({ err }, `${label} failed`)
    return { status: 'error', error: 'server' }
  }
}

export async function submitForm(
  formId: string,
  values: unknown,
  guard: GuardInput,
  page: { locale?: string; path?: string },
): Promise<FormResult> {
  const def = getForm(formId)
  if (!def) return { status: 'error', error: 'server' }
  return safely(`form ${formId}`, async () =>
    startSubmission(await getPayloadClient(), def, values, guard, await requestContext(page), await jar()),
  )
}

export async function verifyFormCode(token: string, code: string): Promise<FormResult> {
  return safely('code check', async () =>
    confirmSubmission(await getPayloadClient(), String(token), String(code), await requestContext({}), await jar()),
  )
}

export async function resendFormCode(token: string, guard: GuardInput): Promise<FormResult> {
  return safely('code resend', async () =>
    resendSubmissionCode(await getPayloadClient(), String(token), guard, await requestContext({})),
  )
}
