import { z } from 'zod'

import { f, withPhone } from '../fields'

/**
 * Free IT assessment (§12.2 Stage 10): three steps checked in the browser one at a time, then
 * once more as a whole on the server. Shared by browser and server.
 */
export const INDUSTRIES = ['manufacturing', 'medical', 'call-center', 'contracting', 'trading', 'other'] as const
export const COMPANY_SIZES = ['1-10', '11-25', '26-50', '51-100', '100+'] as const
export const SITE_COUNTS = ['1', '2-3', '4-10', '10+'] as const
export const IT_SUPPORT = ['none', 'in-house', 'outside', 'mix'] as const
export const DEVICE_COUNTS = ['1-10', '11-25', '26-50', '51-100', '100+'] as const
export const SERVERS = ['yes', 'no', 'not-sure'] as const
export const PAIN_POINTS = [
  'slow-network',
  'breakdowns',
  'backups',
  'security',
  'email',
  'no-docs',
  'slow-support',
  'new-office',
  'cost',
  'other',
] as const
export const CONTACT_METHODS = ['whatsapp', 'call', 'email'] as const
export const BEST_TIMES = ['morning', 'afternoon'] as const
export const VISIT_TYPES = ['on-site', 'remote', 'either'] as const

export const assessmentSchema = withPhone(
  z.object({
    // Step 1: your company
    company: f.company(),
    industry: f.optionalChoice(INDUSTRIES),
    companySize: f.choice(COMPANY_SIZES),
    sites: f.optionalChoice(SITE_COUNTS),
    governorate: f.governorate(),
    // Step 2: your IT today
    itSupport: f.optionalChoice(IT_SUPPORT),
    devices: f.optionalChoice(DEVICE_COUNTS),
    servers: f.optionalChoice(SERVERS),
    painPoints: z.array(z.enum(PAIN_POINTS), { error: 'choice' }).max(PAIN_POINTS.length).default([]),
    notes: f.optionalMessage(1500),
    // Step 3: how to reach you
    name: f.name(),
    jobTitle: f.optionalText(100),
    email: f.email(),
    phone: f.phone(),
    preferredContact: f.choice(CONTACT_METHODS).default('whatsapp'),
    bestTime: f.optionalChoice(BEST_TIMES),
    visitType: f.choice(VISIT_TYPES).default('either'),
    /** The health-check lead this visitor came from ("Book a free assessment" on the result). */
    quizLeadId: z.coerce.number().int().positive().optional().catch(undefined),
  }),
)

/** The fields each step checks before Next. */
export const ASSESSMENT_STEPS: (keyof z.input<typeof assessmentSchema>)[][] = [
  ['company', 'industry', 'companySize', 'sites', 'governorate'],
  ['itSupport', 'devices', 'servers', 'painPoints', 'notes'],
  ['name', 'jobTitle', 'email', 'phone', 'preferredContact', 'bestTime', 'visitType'],
]

export type AssessmentInput = z.input<typeof assessmentSchema>
export type AssessmentData = z.output<typeof assessmentSchema>

/** What the quiz hands over to the assessment form (kept in sessionStorage, never in the URL). */
export const ASSESSMENT_PREFILL_KEY = 'cp:assessment-prefill'
export const ASSESSMENT_PROGRESS_KEY = 'cp:assessment-progress'
