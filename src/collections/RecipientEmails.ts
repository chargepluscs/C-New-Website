import type { CollectionBeforeChangeHook, CollectionConfig, Endpoint, PayloadRequest } from 'payload'

import { hasRole, isAdmin, isStaff } from '../access'
import { checkCode, resendCode, startVerification } from '../lib/verification/codes'

/**
 * Every address that receives form emails (§8.1 H): info@, per-service request emails, any future
 * recipient. A new or changed address gets a 6-digit code and stays "pending" until an admin
 * enters that code here; SiteSettings and Services can only pick verified addresses.
 * Only admins can add, change, verify or remove addresses; every change is logged on the record.
 */

type Ctx = {
  recipientVerified?: { by: string }
  sendCode?: boolean
  /** Seed/setup: don't email a code. */
  skipCode?: boolean
  /** Extra line for the change log. */
  logAction?: string
}

const actor = (req: PayloadRequest) =>
  (req.user && 'email' in req.user && typeof req.user.email === 'string' && req.user.email) || 'system'

const logEntry = (req: PayloadRequest, action: string) => ({
  at: new Date().toISOString(),
  by: actor(req),
  action,
})

const statusAndLog: CollectionBeforeChangeHook = ({ data, originalDoc, operation, req }) => {
  const ctx = req.context as Ctx
  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : data.email
  data.email = email
  const log = [...((originalDoc?.log as unknown[]) ?? [])]

  if (ctx.recipientVerified) {
    data.status = 'verified'
    data.verifiedBy = ctx.recipientVerified.by
    data.verifiedAt = new Date().toISOString()
    log.push(logEntry(req, 'verified with code'))
  } else if (operation === 'create' || email !== originalDoc?.email) {
    // New or changed address: unverified until its code is entered.
    data.status = 'pending'
    data.verifiedBy = null
    data.verifiedAt = null
    log.push(
      logEntry(req, operation === 'create' ? `added ${email}` : `changed ${originalDoc?.email} → ${email}`),
    )
    if (!ctx.skipCode) req.context.sendCode = true
  } else {
    // The status can't be set by hand.
    data.status = originalDoc?.status
    data.verifiedBy = originalDoc?.verifiedBy
    data.verifiedAt = originalDoc?.verifiedAt
    if (data.label !== originalDoc?.label) log.push(logEntry(req, `label set to "${data.label ?? ''}"`))
  }
  if (ctx.logAction) log.push(logEntry(req, ctx.logAction))
  data.log = log.slice(-50)
  return data
}

async function latestPending(req: PayloadRequest, id: number) {
  const res = await req.payload.find({
    collection: 'email-verifications',
    where: { and: [{ recipient: { equals: id } }, { status: { equals: 'pending' } }] },
    sort: '-createdAt',
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return res.docs[0] ?? null
}

const adminOnly = (req: PayloadRequest) => hasRole(req.user as never, 'admin')

const verifyEndpoint: Endpoint = {
  path: '/:id/verify',
  method: 'post',
  handler: async (req) => {
    if (!adminOnly(req)) return Response.json({ error: 'Admins only' }, { status: 403 })
    const id = Number(req.routeParams?.id)
    const body = (await req.json?.().catch(() => ({}))) as { code?: string }
    const pending = await latestPending(req, id)
    if (!pending) return Response.json({ error: 'No code is waiting. Send a new one.' }, { status: 400 })
    const check = await checkCode(req.payload, pending.token, String(body.code ?? ''), { purpose: 'recipient' })
    if (!check.ok) {
      const error =
        check.reason === 'wrong'
          ? `Wrong code. ${check.triesLeft} ${check.triesLeft === 1 ? 'try' : 'tries'} left.`
          : check.reason === 'expired'
            ? 'This code has expired. Send a new one.'
            : 'Too many wrong tries: this code is cancelled. Send a new one.'
      return Response.json({ error }, { status: 400 })
    }
    const doc = await req.payload.update({
      collection: 'recipient-emails',
      id,
      data: {},
      req,
      context: { recipientVerified: { by: actor(req) } } satisfies Ctx,
    })
    return Response.json({ ok: true, status: doc.status })
  },
}

const resendEndpoint: Endpoint = {
  path: '/:id/resend',
  method: 'post',
  handler: async (req) => {
    if (!adminOnly(req)) return Response.json({ error: 'Admins only' }, { status: 403 })
    const id = Number(req.routeParams?.id)
    const doc = await req.payload.findByID({ collection: 'recipient-emails', id, depth: 0, req })
    if (doc.status === 'verified') return Response.json({ error: 'Already verified.' }, { status: 400 })
    const pending = await latestPending(req, id)
    const r = pending
      ? await resendCode(req.payload, pending.token, { purpose: 'recipient' })
      : await startVerification(req.payload, { purpose: 'recipient', email: doc.email, recipient: id })
    if (!r.ok) {
      const wait = 'retryAfterSeconds' in r && r.retryAfterSeconds ? ` Try again in ${r.retryAfterSeconds} s.` : ''
      return Response.json({ error: `Can't send a code yet.${wait}` }, { status: 429 })
    }
    await req.payload.update({
      collection: 'recipient-emails',
      id,
      data: {},
      req,
      context: { logAction: 'code re-sent' } satisfies Ctx,
    })
    return Response.json({ ok: true })
  },
}

export const RecipientEmails: CollectionConfig = {
  slug: 'recipient-emails',
  labels: { singular: 'Recipient email', plural: 'Recipient emails' },
  admin: {
    group: 'Settings',
    useAsTitle: 'email',
    defaultColumns: ['email', 'label', 'status', 'verifiedAt'],
    description:
      'Addresses that receive form emails. A new address gets a 6-digit code and must be verified here before forms can use it.',
  },
  // Editors can see addresses (to pick one on a service) but only admins can change them.
  // Server code (Local API) may read them too: Payload checks "verified only" on SiteSettings
  // and Services with read access, even for trusted scripts (seed, setup) that have no user.
  // REST and GraphQL stay staff-only.
  access: {
    read: (args) => args.req.payloadAPI === 'local' || isStaff(args),
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  endpoints: [verifyEndpoint, resendEndpoint],
  hooks: {
    beforeChange: [statusAndLog],
    afterChange: [
      async ({ doc, req }) => {
        if (!req.context.sendCode) return doc
        req.context.sendCode = false
        try {
          await startVerification(req.payload, { purpose: 'recipient', email: doc.email, recipient: doc.id, req })
        } catch (err) {
          req.payload.logger.error({ err }, `verification code to ${doc.email} not sent`)
        }
        return doc
      },
    ],
    afterDelete: [
      ({ doc, req }) => {
        req.payload.logger.info(`recipient-emails: ${actor(req)} removed ${doc.email}`)
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'email', type: 'email', required: true, unique: true },
        { name: 'label', type: 'text', admin: { description: 'e.g. "Sales inbox", "Surveillance engineer"' } },
      ],
    },
    {
      name: 'verify',
      type: 'ui',
      admin: { components: { Field: '@/components/admin/recipient-verify#RecipientVerify' } },
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'pending',
      index: true,
      options: [
        { label: 'Pending (code sent)', value: 'pending' },
        { label: 'Verified', value: 'verified' },
      ],
      admin: { position: 'sidebar', readOnly: true },
    },
    { name: 'verifiedBy', type: 'text', admin: { position: 'sidebar', readOnly: true } },
    {
      name: 'verifiedAt',
      type: 'date',
      admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'log',
      type: 'array',
      labels: { singular: 'Change', plural: 'Change log' },
      admin: { readOnly: true, initCollapsed: true },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'at', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } },
            { name: 'by', type: 'text' },
            { name: 'action', type: 'text' },
          ],
        },
      ],
    },
  ],
}

/** Only verified addresses can be picked (also enforced when the document is saved). */
export const verifiedRecipientsOnly = () => ({ status: { equals: 'verified' } })
