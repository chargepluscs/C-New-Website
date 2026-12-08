import { contentCollection } from './_shared'

/** Rows of the plan comparison table; each row says what every plan gets. */
export const PlanFeatures = contentCollection({
  slug: 'plan-features',
  singular: 'Plan feature',
  plural: 'Plan features',
  useAsTitle: 'label',
  columns: ['label', 'group', 'order', 'isPlaceholder'],
  fields: [
    { name: 'label', type: 'text', required: true, localized: true },
    {
      name: 'group',
      type: 'text',
      localized: true,
      admin: { description: 'Table section, e.g. "Support" or "Security"' },
    },
    { name: 'description', type: 'text', localized: true },
    {
      name: 'values',
      type: 'array',
      labels: { singular: 'Plan value', plural: 'Value per plan' },
      admin: { description: 'One row per plan. Plans without a row show "—".' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'plan', type: 'relationship', relationTo: 'plans', required: true },
            {
              name: 'availability',
              type: 'select',
              required: true,
              defaultValue: 'included',
              options: [
                { label: 'Included', value: 'included' },
                { label: 'Not included', value: 'excluded' },
                { label: 'Text (see note)', value: 'text' },
              ],
            },
            {
              name: 'note',
              type: 'text',
              localized: true,
              admin: { description: 'e.g. "Business hours" or "Monthly"' },
            },
          ],
        },
      ],
    },
  ],
})
