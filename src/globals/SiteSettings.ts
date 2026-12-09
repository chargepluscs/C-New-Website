import type { GlobalConfig } from 'payload'

import { anyone, isAdmin } from '../access'
import { verifiedRecipientsOnly } from '../collections/RecipientEmails'
import { hrefField } from '../fields'
import { revalidateGlobal } from '../hooks/revalidate'

/**
 * Contact details, offices, socials, analytics IDs, announcement bar and assistant switch.
 * Read by src/lib/settings.ts, which falls back to src/lib/site.ts for anything empty.
 * NEXT_PUBLIC_WHATSAPP_NUMBER (if set at build time) overrides the WhatsApp numbers here.
 */
export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site settings',
  admin: { group: 'Settings' },
  // Admin-only: analytics IDs and assistant instructions are not for every editor.
  access: { read: anyone, update: isAdmin },
  hooks: { afterChange: [revalidateGlobal] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Contact',
          fields: [
            {
              name: 'whatsapp',
              type: 'group',
              label: 'WhatsApp numbers',
              admin: {
                description: 'International format, digits only (e.g. 201080855155).',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'egypt', type: 'text', label: 'Egypt (default)' },
                    { name: 'ksa', type: 'text', label: 'Saudi Arabia' },
                    { name: 'uae', type: 'text', label: 'UAE' },
                  ],
                },
              ],
            },
            {
              name: 'phones',
              type: 'array',
              fields: [{ name: 'number', type: 'text', required: true }],
            },
            {
              type: 'row',
              fields: [
                { name: 'email', type: 'email' },
                { name: 'careersEmail', type: 'email' },
              ],
            },
            {
              name: 'showCareers',
              type: 'checkbox',
              label: 'Show careers page',
              defaultValue: false,
              admin: {
                description:
                  'Off: no Careers link in the menu or footer, /careers returns "not found" and is left out of the sitemap. Jobs stay editable here.',
              },
            },
            {
              name: 'formRecipients',
              type: 'group',
              label: 'Form recipients',
              admin: {
                description:
                  'Who gets the emails from the website forms. Only verified addresses can be picked: add and verify them under Settings → Recipient emails. With none set, emails go to the server fallback address; leads are always saved in Sales → Leads.',
              },
              fields: [
                {
                  name: 'contact',
                  type: 'relationship',
                  relationTo: 'recipient-emails',
                  hasMany: true,
                  filterOptions: verifiedRecipientsOnly,
                  label: 'Contact form',
                },
                {
                  name: 'serviceRequests',
                  type: 'relationship',
                  relationTo: 'recipient-emails',
                  hasMany: true,
                  filterOptions: verifiedRecipientsOnly,
                  label: 'Service requests (default)',
                  admin: { description: 'Used when a service has no request email of its own.' },
                },
                {
                  name: 'contactAutoReply',
                  type: 'checkbox',
                  defaultValue: true,
                  label: 'Send visitors a "we received your message" email (contact form)',
                },
              ],
            },
            {
              name: 'clientPortalUrl',
              type: 'text',
              admin: { description: 'Odoo help desk' },
            },
            {
              name: 'offices',
              type: 'array',
              admin: { description: 'Shown on the contact page, footer and coverage map.' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'city', type: 'text', required: true, localized: true },
                    {
                      name: 'role',
                      type: 'text',
                      localized: true,
                      admin: { description: 'e.g. "Headquarters · on-site team"' },
                    },
                    { name: 'hq', type: 'checkbox', label: 'Headquarters' },
                  ],
                },
                { name: 'address', type: 'textarea', localized: true },
                {
                  type: 'row',
                  fields: [
                    { name: 'phone', type: 'text' },
                    {
                      name: 'mapUrl',
                      type: 'text',
                      admin: { description: 'Google Maps link' },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'lon',
                      type: 'number',
                      required: true,
                      admin: { description: 'Longitude (map pin)' },
                    },
                    {
                      name: 'lat',
                      type: 'number',
                      required: true,
                      admin: { description: 'Latitude (map pin)' },
                    },
                  ],
                },
              ],
            },
            {
              name: 'socials',
              type: 'group',
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'facebook', type: 'text' },
                    { name: 'instagram', type: 'text' },
                    { name: 'linkedin', type: 'text' },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'youtube', type: 'text' },
                    { name: 'tiktok', type: 'text' },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Announcement bar',
          fields: [
            {
              name: 'announcement',
              type: 'group',
              fields: [
                { name: 'enabled', type: 'checkbox', defaultValue: true },
                {
                  type: 'row',
                  fields: [
                    { name: 'badge', type: 'text', localized: true },
                    { name: 'text', type: 'text', localized: true },
                  ],
                },
                {
                  type: 'row',
                  fields: [{ name: 'cta', type: 'text', localized: true }, hrefField('href')],
                },
              ],
            },
          ],
        },
        {
          label: 'Analytics',
          description: 'Loaded only after cookie consent (Phase 5).',
          fields: [
            {
              name: 'analytics',
              type: 'group',
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'gtmId', type: 'text', label: 'GTM container ID' },
                    { name: 'ga4Id', type: 'text', label: 'GA4 measurement ID' },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'metaPixelId', type: 'text', label: 'Meta Pixel ID' },
                    { name: 'clarityId', type: 'text', label: 'Microsoft Clarity ID' },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'AI assistant',
          description: 'The assistant itself arrives in Phase 4.',
          fields: [
            {
              name: 'assistant',
              type: 'group',
              fields: [
                { name: 'enabled', type: 'checkbox', defaultValue: false },
                {
                  name: 'instructions',
                  type: 'textarea',
                  admin: { description: 'Extra instructions for the assistant (tone, limits).' },
                },
                { name: 'maxTokensPerConversation', type: 'number', defaultValue: 4000 },
              ],
            },
          ],
        },
      ],
    },
  ],
}
