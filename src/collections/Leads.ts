import type { CollectionConfig } from 'payload'

import { isAdmin, isStaff } from '../access'
import { GOVERNORATES, governorateLabel } from '../lib/forms/egypt'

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
    { name: 'painPoints', type: 'textarea' },
    { name: 'message', type: 'textarea' },
    { name: 'pageUrl', type: 'text' },
    {
      type: 'collapsible',
      label: 'Health check result',
      admin: { initCollapsed: true },
      fields: [
        { name: 'quizScore', type: 'number' },
        { name: 'quizAnswers', type: 'json' },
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
      name: 'odooLeadId',
      type: 'number',
      admin: { position: 'sidebar', readOnly: true, description: 'Set when synced to Odoo' },
    },
    { name: 'notes', type: 'textarea', admin: { position: 'sidebar' } },
  ],
}
