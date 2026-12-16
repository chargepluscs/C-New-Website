import type { CollectionConfig } from 'payload'

import { isAdmin, isStaff } from '../access'

/**
 * AI assistant conversations, for review (what visitors ask, where the bot falls short) and cost
 * tracking. Written only by the server (src/lib/assistant/chats.ts). Deleted after the retention
 * period in SiteSettings → AI assistant. Readable by staff only, never through the public API.
 */
export const AssistantChats: CollectionConfig = {
  slug: 'assistant-chats',
  labels: { singular: 'Assistant chat', plural: 'Assistant chats' },
  admin: {
    group: 'Sales',
    useAsTitle: 'firstQuestion',
    defaultColumns: ['firstQuestion', 'locale', 'turns', 'lead', 'costUsd', 'lastMessageAt'],
    description: 'Conversations with the AI assistant on the website.',
  },
  access: { read: isStaff, create: () => false, update: isStaff, delete: isAdmin },
  defaultSort: '-lastMessageAt',
  fields: [
    {
      name: 'keyHash',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { hidden: true },
    },
    { name: 'firstQuestion', type: 'text', admin: { readOnly: true } },
    {
      type: 'row',
      fields: [
        {
          name: 'locale',
          type: 'select',
          admin: { readOnly: true },
          options: [
            { label: 'English', value: 'en' },
            { label: 'Arabic', value: 'ar' },
          ],
        },
        { name: 'ipCountry', type: 'text', label: 'Country (from IP)', admin: { readOnly: true } },
        { name: 'turns', type: 'number', defaultValue: 0, label: 'Visitor messages', admin: { readOnly: true } },
      ],
    },
    { name: 'pageUrl', type: 'text', label: 'Started on', admin: { readOnly: true } },
    {
      name: 'messages',
      type: 'json',
      admin: { readOnly: true, description: 'The conversation: [{ role, text, at }].' },
    },
    { name: 'lead', type: 'relationship', relationTo: 'leads', admin: { readOnly: true } },
    {
      name: 'lastMessageAt',
      type: 'date',
      index: true,
      admin: { readOnly: true, position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'usage',
      type: 'group',
      label: 'Tokens',
      admin: { position: 'sidebar' },
      fields: [
        { name: 'input', type: 'number', defaultValue: 0, admin: { readOnly: true } },
        { name: 'output', type: 'number', defaultValue: 0, admin: { readOnly: true } },
        { name: 'cacheRead', type: 'number', defaultValue: 0, admin: { readOnly: true } },
        { name: 'cacheWrite', type: 'number', defaultValue: 0, admin: { readOnly: true } },
      ],
    },
    {
      name: 'costUsd',
      type: 'number',
      label: 'Cost (USD, estimate)',
      defaultValue: 0,
      admin: { readOnly: true, position: 'sidebar' },
    },
    { name: 'notes', type: 'textarea', admin: { position: 'sidebar' } },
  ],
}
