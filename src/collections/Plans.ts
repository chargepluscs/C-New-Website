import { contentCollection } from './_shared'

export const Plans = contentCollection({
  slug: 'plans',
  singular: 'Plan',
  plural: 'Plans',
  useAsTitle: 'name',
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true, localized: true },
        {
          name: 'tagline',
          type: 'text',
          localized: true,
          admin: { description: 'Tier label on the card, e.g. "Essential"' },
        },
      ],
    },
    {
      name: 'audience',
      type: 'text',
      localized: true,
      admin: { description: 'Who it is for, e.g. "Small offices, up to 15 users"' },
    },
    {
      name: 'description',
      type: 'textarea',
      localized: true,
      label: 'Best for',
      admin: { description: 'One sentence on the client this plan is right for (plans page).' },
    },
    {
      type: 'row',
      fields: [
        { name: 'userLimit', type: 'number', min: 1, admin: { description: 'Users covered' } },
        {
          name: 'scheduledVisits',
          type: 'number',
          min: 0,
          admin: { description: 'Scheduled on-site visits a month' },
        },
        {
          name: 'onCallVisits',
          type: 'number',
          min: 0,
          admin: { description: 'On-call (emergency) visits a month' },
        },
        {
          name: 'criticalResponseMinutes',
          type: 'number',
          min: 1,
          admin: { description: 'Critical (P1) response time, minutes' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'priceFromEgp',
          type: 'number',
          min: 0,
          admin: { description: 'Leave empty to show "Request a quote"' },
        },
        {
          name: 'priceNote',
          type: 'text',
          localized: true,
          admin: { description: 'Optional, e.g. "per user / month"' },
        },
        { name: 'popular', type: 'checkbox', admin: { description: 'Highlight as most popular' } },
      ],
    },
    {
      name: 'highlights',
      type: 'array',
      labels: { singular: 'Highlight', plural: 'Highlights (plan card)' },
      fields: [{ name: 'text', type: 'text', required: true, localized: true }],
    },
    {
      name: 'upgradeReasons',
      type: 'array',
      labels: { singular: 'Reason', plural: 'Why step up to this plan' },
      admin: { description: 'What this plan adds over the plan below it (plans page). Leave empty on the first plan.' },
      fields: [{ name: 'text', type: 'text', required: true, localized: true }],
    },
  ],
})
