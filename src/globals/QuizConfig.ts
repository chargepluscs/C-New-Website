import type { GlobalConfig } from 'payload'

import { anyone, isStaff } from '../access'

/**
 * IT health-check quiz settings: NOT USED yet. The draft quiz (questions, weights, bands) is typed
 * in src/lib/health-check/ so Charge+ can review it; it moves here only if they want to edit it.
 */
export const QuizConfig: GlobalConfig = {
  slug: 'quiz-config',
  label: 'IT health check (quiz)',
  // Hidden: the draft quiz lives in code (src/lib/health-check/) until Charge+ wants to edit it here.
  admin: { group: 'Settings', hidden: true },
  access: { read: anyone, update: isStaff },
  fields: [
    { name: 'intro', type: 'textarea', localized: true },
    {
      name: 'questions',
      type: 'array',
      fields: [
        { name: 'question', type: 'text', required: true, localized: true },
        { name: 'help', type: 'text', localized: true },
        {
          name: 'category',
          type: 'select',
          options: [
            { label: 'Backups', value: 'backups' },
            { label: 'Security', value: 'security' },
            { label: 'Network', value: 'network' },
            { label: 'Devices', value: 'devices' },
            { label: 'Support', value: 'support' },
          ],
        },
        { name: 'weight', type: 'number', defaultValue: 1, min: 0 },
        {
          name: 'options',
          type: 'array',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'label', type: 'text', required: true, localized: true },
                { name: 'points', type: 'number', required: true, defaultValue: 0 },
              ],
            },
          ],
        },
      ],
    },
    {
      name: 'resultBands',
      type: 'array',
      labels: { singular: 'Result band', plural: 'Result bands' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'minScore', type: 'number', required: true },
            { name: 'maxScore', type: 'number', required: true },
            {
              name: 'rating',
              type: 'select',
              required: true,
              options: [
                { label: 'Red', value: 'red' },
                { label: 'Amber', value: 'amber' },
                { label: 'Green', value: 'green' },
              ],
            },
          ],
        },
        { name: 'title', type: 'text', required: true, localized: true },
        { name: 'summary', type: 'textarea', localized: true },
      ],
    },
  ],
}
