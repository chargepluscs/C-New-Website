import type { CollectionConfig } from 'payload'

/**
 * 6-digit email codes (src/lib/verification/codes.ts), for visitors' form emails and for the
 * admin's recipient addresses. Codes are stored hashed. A visitor's form submission waits here
 * (`pending`) until the code is entered; unverified items are deleted after 24 hours.
 * Hidden from the admin and closed to the API: only server code touches it.
 */
export const EmailVerifications: CollectionConfig = {
  slug: 'email-verifications',
  admin: { hidden: true },
  access: { read: () => false, create: () => false, update: () => false, delete: () => false },
  fields: [
    { name: 'token', type: 'text', required: true, unique: true, index: true },
    {
      name: 'purpose',
      type: 'select',
      required: true,
      options: [
        { label: 'Visitor form', value: 'form' },
        { label: 'Recipient address', value: 'recipient' },
      ],
    },
    { name: 'email', type: 'text', required: true, index: true },
    { name: 'codeHash', type: 'text', required: true },
    { name: 'expiresAt', type: 'date', required: true },
    { name: 'lastSentAt', type: 'date', required: true },
    { name: 'tries', type: 'number', required: true, defaultValue: 0 },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      index: true,
      options: ['pending', 'verified', 'cancelled'].map((v) => ({ label: v, value: v })),
    },
    { name: 'locale', type: 'text' },
    { name: 'formId', type: 'text' },
    { name: 'pending', type: 'json', admin: { description: 'Form submission waiting for the code' } },
    { name: 'recipient', type: 'relationship', relationTo: 'recipient-emails', index: true },
  ],
}
