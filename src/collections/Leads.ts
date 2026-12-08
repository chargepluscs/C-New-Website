import type { CollectionConfig } from 'payload'

import { isAdmin, isStaff } from '../access'

/**
 * Leads from every form (Phase 3 creates them from server actions with overrideAccess).
 * Personal data: readable by staff only, never through the public API.
 */
export const Leads: CollectionConfig = {
  slug: 'leads',
  admin: {
    useAsTitle: 'name',
    group: 'Sales',
    defaultColumns: ['name', 'company', 'source', 'status', 'createdAt'],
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
          name: 'country',
          type: 'select',
          options: [
            { label: 'Egypt', value: 'eg' },
            { label: 'Saudi Arabia', value: 'sa' },
            { label: 'UAE', value: 'ae' },
            { label: 'Other', value: 'other' },
          ],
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
      name: 'source',
      type: 'select',
      required: true,
      options: [
        { label: 'Free IT assessment', value: 'assessment' },
        { label: 'IT health check', value: 'quiz' },
        { label: 'Guide download', value: 'guide' },
        { label: 'Contact', value: 'contact' },
        { label: 'Careers', value: 'careers' },
        { label: 'AI assistant', value: 'assistant' },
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
      name: 'odooLeadId',
      type: 'number',
      admin: { position: 'sidebar', readOnly: true, description: 'Set when synced to Odoo' },
    },
    { name: 'notes', type: 'textarea', admin: { position: 'sidebar' } },
  ],
}
