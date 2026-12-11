/**
 * English names of the assessment answers, for the admin (Leads) and the staff emails. The
 * visitor-facing words are in messages/*.json → Assessment.
 */
export const assessmentLabels = {
  plain: {} as Record<string, string>,
  industry: {
    manufacturing: 'Manufacturing',
    medical: 'Medical',
    'call-center': 'Call center',
    contracting: 'Contracting',
    trading: 'Trading / retail',
    other: 'Other',
  } as Record<string, string>,
  itSupport: {
    none: 'No one',
    'in-house': 'An in-house person',
    outside: 'An outside company',
    mix: 'A mix',
  } as Record<string, string>,
  servers: { yes: 'Yes', no: 'No', 'not-sure': 'Not sure' } as Record<string, string>,
  painPoints: {
    'slow-network': 'Slow network or Wi-Fi',
    breakdowns: 'Frequent breakdowns',
    backups: 'Backups',
    security: 'Viruses / security',
    email: 'Email problems',
    'no-docs': 'No IT documentation',
    'slow-support': 'Slow support',
    'new-office': 'New office setup',
    cost: 'Cost control',
    other: 'Other',
  } as Record<string, string>,
  contact: { whatsapp: 'WhatsApp', call: 'Phone call', email: 'Email' } as Record<string, string>,
  bestTime: { morning: 'Morning', afternoon: 'Afternoon' } as Record<string, string>,
  visitType: { 'on-site': 'On site', remote: 'Remote', either: 'Either' } as Record<string, string>,
}

/** "a, b" from answer values, or null when none. */
export const labelList = (values: readonly string[] | null | undefined, labels: Record<string, string>) =>
  values?.length ? values.map((v) => labels[v] ?? v).join(', ') : null
