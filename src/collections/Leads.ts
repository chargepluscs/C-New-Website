import type { CollectionConfig, Endpoint } from 'payload'

import { isAdmin, isStaff } from '../access'
import { GOVERNORATES, governorateLabel } from '../lib/forms/egypt'
import {
  BEST_TIMES,
  CONTACT_METHODS,
  DEVICE_COUNTS,
  INDUSTRIES,
  IT_SUPPORT,
  PAIN_POINTS,
  SERVERS,
  SITE_COUNTS,
  VISIT_TYPES,
} from '../lib/forms/schemas/assessment'
import { assessmentLabels as L } from '../lib/forms/staff-labels'
import { syncLead } from '../lib/crm/sync'

const opts = (values: readonly string[], labels: Record<string, string>) =>
  values.map((value) => ({ label: labels[value] ?? value, value }))

/** "Retry sync" in the admin: pushes the lead to CP Manager now, even after it gave up. */
const crmRetryEndpoint: Endpoint = {
  path: '/:id/crm-retry',
  method: 'post',
  handler: async (req) => {
    if (!(await isStaff({ req } as Parameters<typeof isStaff>[0]))) {
      return Response.json({ error: 'Staff only' }, { status: 403 })
    }
    const id = Number(req.routeParams?.id)
    if (!Number.isInteger(id)) return Response.json({ error: 'Bad lead ID' }, { status: 400 })
    const outcome = await syncLead(req.payload, id, { manual: true })
    return Response.json({ ok: outcome.status === 'synced', ...outcome })
  },
}

/**
 * Leads from every form (Phase 3 creates them from server actions with overrideAccess).
 * Personal data: readable by staff only, never through the public API.
 */
export const Leads: CollectionConfig = {
  slug: 'leads',
  admin: {
    useAsTitle: 'name',
    group: 'Sales',
    defaultColumns: ['name', 'company', 'source', 'service', 'status', 'notification.status', 'createdAt'],
  },
  access: { read: isStaff, create: isAdmin, update: isStaff, delete: isAdmin },
  defaultSort: '-createdAt',
  endpoints: [crmRetryEndpoint],
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'company', type: 'text' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'email', type: 'email' },
        { name: 'phone', type: 'text' },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'companySize',
          type: 'select',
          options: ['1-10', '11-25', '26-50', '51-100', '100+'].map((v) => ({ label: v, value: v })),
        },
        {
          name: 'governorate',
          type: 'select',
          label: 'Governorate / city',
          options: GOVERNORATES.map((value) => ({ label: governorateLabel[value], value })),
        },
        {
          name: 'locale',
          type: 'select',
          options: [
            { label: 'English', value: 'en' },
            { label: 'Arabic', value: 'ar' },
          ],
        },
      ],
    },
    {
      name: 'countryLegacy',
      type: 'text',
      label: 'Country (old form)',
      admin: {
        readOnly: true,
        description: 'From the old country field (eg/sa/ae/other), before the site became Egypt only.',
        condition: (data) => Boolean(data?.countryLegacy),
      },
    },
    {
      name: 'source',
      type: 'select',
      required: true,
      options: [
        { label: 'Free IT assessment', value: 'assessment' },
        { label: 'IT health check', value: 'quiz' },
        { label: 'Guide download', value: 'guide' },
        { label: 'Contact', value: 'contact' },
        { label: 'Service request', value: 'service-request' },
        { label: 'Careers', value: 'careers' },
        { label: 'AI assistant', value: 'assistant' },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'emailVerified',
          type: 'checkbox',
          label: 'Email verified',
          admin: { readOnly: true, description: 'The visitor entered the code sent to this address.' },
        },
        {
          name: 'ipCountry',
          type: 'text',
          label: 'Country (from IP)',
          admin: { readOnly: true, description: 'From Cloudflare, when the site runs behind it.' },
        },
      ],
    },
    {
      name: 'topic',
      type: 'select',
      admin: { description: 'Contact form topic' },
      options: [
        { label: 'Sales', value: 'sales' },
        { label: 'Support', value: 'support' },
        { label: 'Partnership', value: 'partnership' },
        { label: 'Other', value: 'other' },
      ],
    },
    {
      type: 'collapsible',
      label: 'Free IT assessment',
      admin: { initCollapsed: false, condition: (data) => data?.source === 'assessment' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'jobTitle', type: 'text' },
            { name: 'industry', type: 'select', options: opts(INDUSTRIES, L.industry) },
            { name: 'sites', type: 'select', label: 'Sites / branches', options: opts(SITE_COUNTS, L.plain) },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'itSupport', type: 'select', label: 'IT looked after by', options: opts(IT_SUPPORT, L.itSupport) },
            { name: 'devices', type: 'select', label: 'Computers and laptops', options: opts(DEVICE_COUNTS, L.plain) },
            { name: 'servers', type: 'select', label: 'Servers on site', options: opts(SERVERS, L.servers) },
          ],
        },
        {
          name: 'painPoints',
          type: 'select',
          hasMany: true,
          label: "What's bothering them",
          options: opts(PAIN_POINTS, L.painPoints),
        },
        {
          type: 'row',
          fields: [
            {
              name: 'preferredContact',
              type: 'select',
              label: 'Preferred contact',
              options: opts(CONTACT_METHODS, L.contact),
            },
            { name: 'bestTime', type: 'select', label: 'Best time', options: opts(BEST_TIMES, L.bestTime) },
            { name: 'visitType', type: 'select', label: 'Visit', options: opts(VISIT_TYPES, L.visitType) },
          ],
        },
        {
          name: 'relatedLead',
          type: 'relationship',
          relationTo: 'leads',
          label: 'From health check',
          admin: { description: 'The IT health check this visitor took before booking.' },
        },
      ],
    },
    { name: 'message', type: 'textarea' },
    { name: 'pageUrl', type: 'text' },
    {
      type: 'collapsible',
      label: 'Health check result',
      admin: { initCollapsed: true },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'quizScore', type: 'number', label: 'Score (0–100)', admin: { readOnly: true } },
            {
              name: 'quizBand',
              type: 'select',
              label: 'Band',
              admin: { readOnly: true },
              options: [
                { label: 'Strong (80–100)', value: 'strong' },
                { label: 'Steady, with gaps (60–79)', value: 'steady' },
                { label: 'At risk (40–59)', value: 'at-risk' },
                { label: 'Needs attention now (0–39)', value: 'attention' },
              ],
            },
            { name: 'quizVersion', type: 'text', label: 'Quiz version', admin: { readOnly: true } },
          ],
        },
        {
          name: 'quizAnswers',
          type: 'json',
          admin: {
            readOnly: true,
            description: 'Answers (0–3 per question), area scores and top priorities, as scored on the server.',
          },
        },
      ],
    },
    { name: 'guide', type: 'relationship', relationTo: 'guides' },
    {
      name: 'service',
      type: 'relationship',
      relationTo: 'services',
      index: true,
      admin: { description: 'The service requested ("Request this service" form).' },
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'new',
      admin: { position: 'sidebar' },
      options: [
        { label: 'New', value: 'new' },
        { label: 'Contacted', value: 'contacted' },
        { label: 'Qualified', value: 'qualified' },
        { label: 'Won', value: 'won' },
        { label: 'Lost', value: 'lost' },
        { label: 'Spam', value: 'spam' },
      ],
    },
    {
      name: 'notification',
      type: 'group',
      label: 'Email to Charge+',
      admin: {
        position: 'sidebar',
        description: 'If sending failed, the lead is still here: follow it up from the admin.',
      },
      fields: [
        {
          name: 'status',
          type: 'select',
          defaultValue: 'pending',
          admin: { readOnly: true },
          options: [
            { label: 'Pending', value: 'pending' },
            { label: 'Sent', value: 'sent' },
            { label: 'FAILED (not emailed)', value: 'failed' },
          ],
        },
        { name: 'sentTo', type: 'text', admin: { readOnly: true } },
        { name: 'sentAt', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
        { name: 'error', type: 'textarea', admin: { readOnly: true } },
      ],
    },
    {
      name: 'crm',
      type: 'group',
      label: 'CP Manager sync',
      admin: {
        position: 'sidebar',
        description: 'Sent to CP Manager after the form; retried every 10 minutes if it fails.',
      },
      fields: [
        {
          name: 'status',
          type: 'select',
          defaultValue: 'off',
          admin: { readOnly: true },
          options: [
            { label: 'Off (CP Manager not connected)', value: 'off' },
            { label: 'Waiting / retrying', value: 'pending' },
            { label: 'Synced', value: 'synced' },
            { label: 'FAILED (gave up)', value: 'failed' },
          ],
        },
        { name: 'cpmId', type: 'text', label: 'CP Manager ID', admin: { readOnly: true } },
        { name: 'attempts', type: 'number', defaultValue: 0, admin: { readOnly: true } },
        { name: 'lastError', type: 'textarea', admin: { readOnly: true } },
        { name: 'syncedAt', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
        { name: 'nextAttemptAt', type: 'date', index: true, admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
        {
          name: 'retry',
          type: 'ui',
          admin: { components: { Field: '@/components/admin/crm-retry#CrmRetry' } },
        },
      ],
    },
    { name: 'notes', type: 'textarea', admin: { position: 'sidebar' } },
  ],
}
