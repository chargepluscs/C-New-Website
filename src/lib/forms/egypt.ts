/**
 * Where a lead is (§12.2 Stage 9: Egypt only). Used by the contact and assessment forms and the
 * Leads collection; labels are in messages/*.json → Forms.governorates (site) and below (admin).
 */
export const GOVERNORATES = [
  'cairo',
  'giza',
  'alexandria',
  '10th-of-ramadan',
  '6th-of-october',
  'sokhna-suez',
  'other',
] as const

export type Governorate = (typeof GOVERNORATES)[number]

/** English names, for the admin and staff emails. */
export const governorateLabel: Record<Governorate, string> = {
  cairo: 'Cairo',
  giza: 'Giza',
  alexandria: 'Alexandria',
  '10th-of-ramadan': '10th of Ramadan',
  '6th-of-october': '6th of October',
  'sokhna-suez': 'Sokhna / Suez',
  other: 'Other',
}
