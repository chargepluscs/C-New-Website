import { type GlobalBeforeChangeHook, type GlobalConfig, ValidationError } from 'payload'

import { anyone, isAdmin, isAdminField } from '../access'
import { verifiedRecipientsOnly } from '../collections/RecipientEmails'
import { hrefField } from '../fields'
import { revalidateGlobal } from '../hooks/revalidate'
import { resolveChannelId } from '../lib/youtube/channel'
import { isChannelId } from '../lib/youtube/ids'

/**
 * YouTube channel URL saved → look up and store its channel ID (§8.1 D). A failed lookup blocks
 * the save with the reason, unless the save already carries a valid ID (e.g. the seed, offline).
 */
const youtubeChannel: GlobalBeforeChangeHook = async ({ data, originalDoc }) => {
  const yt = data.youtube
  if (!yt) return data
  // Partial updates (e.g. only the switch) keep the saved URL and ID.
  if (yt.channelUrl === undefined) {
    yt.channelUrl = originalDoc?.youtube?.channelUrl ?? null
    if (yt.channelId === undefined) yt.channelId = originalDoc?.youtube?.channelId ?? null
  }
  const url = (yt.channelUrl ?? '').trim()
  if (!url) {
    yt.channelId = null
    return data
  }
  const changed = url !== (originalDoc?.youtube?.channelUrl ?? '').trim()
  if (!changed && isChannelId(yt.channelId)) return data
  try {
    yt.channelId = await resolveChannelId(url)
  } catch (e) {
    if (isChannelId(yt.channelId) && yt.channelId !== originalDoc?.youtube?.channelId) return data
    throw new ValidationError({
      global: 'site-settings',
      errors: [{ path: 'youtube.channelUrl', message: (e as Error).message }],
    })
  }
  return data
}

/**
 * Contact details, offices, socials, analytics IDs, announcement bar and assistant switch.
 * Read by src/lib/settings.ts, which falls back to src/lib/site.ts for anything empty.
 * NEXT_PUBLIC_WHATSAPP_NUMBER (if set at build time) overrides the WhatsApp number here.
 */
export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site settings',
  admin: { group: 'Settings' },
  // Admin-only: analytics IDs and assistant instructions are not for every editor.
  access: { read: anyone, update: isAdmin },
  hooks: { beforeChange: [youtubeChannel], afterChange: [revalidateGlobal] },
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
              label: 'WhatsApp',
              fields: [
                {
                  name: 'egypt',
                  type: 'text',
                  label: 'WhatsApp number',
                  admin: {
                    description:
                      'The one number every WhatsApp button uses. International format, digits only (e.g. 201080855155).',
                  },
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
                  name: 'assessment',
                  type: 'relationship',
                  relationTo: 'recipient-emails',
                  hasMany: true,
                  filterOptions: verifiedRecipientsOnly,
                  label: 'Free IT assessment and health check',
                  admin: {
                    description:
                      'Assessment requests and IT health check results. Empty: they go to the contact form recipients.',
                  },
                },
                {
                  name: 'assessmentAutoReply',
                  type: 'checkbox',
                  defaultValue: true,
                  label: 'Send visitors a "we got your assessment request" email',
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
              admin: {
                description:
                  'Client help desk (ticket portal), a full https:// address. Leave empty to show the site’s own "Coming soon" page.',
              },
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
          label: 'YouTube',
          description:
            "The channel's latest uploads (up to 15) show on the site automatically, refreshed every hour. Hand-picked videos go in Content → Videos.",
          fields: [
            {
              name: 'youtube',
              type: 'group',
              fields: [
                {
                  name: 'channelUrl',
                  type: 'text',
                  label: 'Channel URL',
                  admin: { description: 'e.g. https://www.youtube.com/@ChargePlus-cpcs' },
                },
                {
                  name: 'channelId',
                  type: 'text',
                  label: 'Channel ID',
                  admin: { readOnly: true, description: 'Looked up from the URL when you save.' },
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'enabled',
                      type: 'checkbox',
                      label: 'Show videos on the site',
                      defaultValue: true,
                      admin: { description: 'The videos page, the homepage section and related videos.' },
                    },
                    {
                      name: 'homeCount',
                      type: 'number',
                      label: 'Videos on the homepage',
                      defaultValue: 3,
                      min: 0,
                      max: 12,
                      admin: { description: '0 hides the homepage section.' },
                    },
                  ],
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
          description:
            'The chat on the website (Claude Haiku). It answers only from this site’s content, looked up per question. Needs ANTHROPIC_API_KEY on the server. Conversations: Sales → Assistant chats.',
          fields: [
            {
              name: 'assistant',
              type: 'group',
              fields: [
                {
                  name: 'enabled',
                  type: 'checkbox',
                  defaultValue: false,
                  admin: { description: 'Shows the chat button on every page.' },
                },
                {
                  name: 'instructions',
                  type: 'textarea',
                  // Not for the public API: site settings are readable by anyone.
                  access: { read: isAdminField },
                  admin: {
                    description:
                      'Extra instructions for the assistant (tone, offers to mention, topics to avoid). Facts belong in the content itself, not here.',
                  },
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'maxTokensPerChat',
                      type: 'number',
                      defaultValue: 100000,
                      min: 10000,
                      admin: {
                        description:
                          'Tokens one chat may use in total (about 100,000 ≈ US$0.01 with Haiku). Past this, the visitor is asked to continue on WhatsApp.',
                      },
                    },
                    {
                      name: 'maxMessagesPerChat',
                      type: 'number',
                      defaultValue: 30,
                      min: 5,
                      admin: { description: 'Visitor messages per chat.' },
                    },
                    {
                      name: 'retentionDays',
                      type: 'number',
                      defaultValue: 90,
                      min: 7,
                      admin: { description: 'Chats older than this are deleted.' },
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}
