/**
 * Homepage section data (structure only — all copy lives in messages/{en,ar}.json under the
 * matching namespace + id).
 *
 * Phase 2 replaces these arrays with Payload collections/globals (Services, Industries,
 * CaseStudies, Plans, Testimonials, Partners, Posts, Guides, Site settings). Keep the ids as
 * slugs so the switch is mechanical: each section asks for `{ id, ...fields }` and gets the
 * localized strings from the CMS instead of next-intl.
 *
 * Anything marked PLACEHOLDER must be confirmed or supplied by Charge+ before launch.
 */
import type { BentoSize } from '@/components/ui/bento'
import type { IconName } from '@/components/icons/icon-map'
import { routes } from '@/lib/routes'

/* ---------------------------------------------------------------- Hero */

// PLACEHOLDER: number of companies served ("Trusted by XX+ companies").
export const trustedCompanyCount = 120

/* ---------------------------------------------------------------- Client logos */

export type ClientLogo = { id: string; name: string; logo: string; width: number; height: number }

// Logos taken from the old website (public/uploads/home/partners + portfolio), converted to WebP.
// PLACEHOLDER: confirm permission to show each logo; supply SVG/high-res versions if possible.
export const clientLogos: ClientLogo[] = [
  { id: 'rmg', name: 'RMG Group', logo: '/clients/rmg.webp', width: 187, height: 120 },
  { id: 'evaco', name: 'Evaco', logo: '/clients/evaco.webp', width: 237, height: 120 },
  { id: 'euronox', name: 'Euronox', logo: '/clients/euronox.webp', width: 320, height: 58 },
  {
    id: 'canon-medical',
    name: 'Canon Medical',
    logo: '/clients/canon-medical.webp',
    width: 320,
    height: 98,
  },
  {
    id: 'hassan-allam',
    name: 'Hassan Allam Properties',
    logo: '/clients/hassan-allam.webp',
    width: 221,
    height: 120,
  },
  {
    id: 'e-espresso',
    name: 'E Espresso',
    logo: '/clients/e-espresso.webp',
    width: 246,
    height: 120,
  },
  {
    id: 'egy-property',
    name: 'Egy Property',
    logo: '/clients/egy-property.webp',
    width: 320,
    height: 106,
  },
  {
    id: 'elbadr',
    name: 'Elbadr Light Industries',
    logo: '/clients/elbadr.webp',
    width: 320,
    height: 81,
  },
  {
    id: 'am-medical',
    name: 'AM Medical',
    logo: '/clients/am-medical.webp',
    width: 208,
    height: 120,
  },
  {
    id: 'just-finance',
    name: 'Just Finance',
    logo: '/clients/just-finance.webp',
    width: 280,
    height: 120,
  },
]

/* ---------------------------------------------------------------- "What do you need?" */

export type Intent = { id: string; icon: IconName; href: string }

export const intents: Intent[] = [
  { id: 'support', icon: 'lifeBuoy', href: routes.plans },
  { id: 'new-office', icon: 'building', href: routes.service('network') },
  { id: 'cameras', icon: 'cctv', href: routes.service('surveillance') },
  { id: 'security', icon: 'shield', href: routes.service('cybersecurity') },
]

/* ---------------------------------------------------------------- Services (bento) */

export type Service = { id: string; icon: IconName; size: BentoSize; featured?: boolean }

// Order matters: it fills a 4-column bento without gaps (lg = 2×2, wide = 2×1).
export const services: Service[] = [
  { id: 'managed-it', icon: 'server', size: 'lg', featured: true },
  { id: 'network', icon: 'network', size: 'wide' },
  { id: 'help-desk', icon: 'headset', size: 'sm' },
  { id: 'call-center', icon: 'phone', size: 'sm' },
  { id: 'surveillance', icon: 'cctv', size: 'wide' },
  { id: 'cybersecurity', icon: 'shield', size: 'lg', featured: true },
  { id: 'erp-crm', icon: 'boxes', size: 'sm' },
  { id: 'maintenance', icon: 'wrench', size: 'sm' },
]

/* ---------------------------------------------------------------- Results counters */

export type Stat = { id: string; value: number; decimals?: number }

// PLACEHOLDER: all five numbers need real figures from Charge+.
export const stats: Stat[] = [
  { id: 'clients', value: 120 },
  { id: 'devices', value: 1500 },
  { id: 'response', value: 15 },
  { id: 'uptime', value: 99.9, decimals: 1 },
  { id: 'years', value: 8 },
]

/* ---------------------------------------------------------------- Case studies */

export type CaseStudy = { id: string; services: string[]; logo?: string }

// Facts from the old website's success stories. PLACEHOLDER: confirm client permission.
export const caseStudies: CaseStudy[] = [
  { id: 'rmg', services: ['managed-it', 'help-desk'], logo: '/clients/rmg.webp' },
  { id: 'evaco', services: ['surveillance'], logo: '/clients/evaco.webp' },
  { id: 'euronox', services: ['network', 'managed-it'], logo: '/clients/euronox.webp' },
  {
    id: 'canon-medical',
    services: ['surveillance', 'maintenance'],
    logo: '/clients/canon-medical.webp',
  },
  { id: 'holoul-al-bayan', services: ['call-center', 'network'] },
]

/* ---------------------------------------------------------------- Industries */

// PLACEHOLDER: `image` — add real project photos per industry (plan §4: no stock photos).
export type Industry = { id: string; icon: IconName; image?: string }

export const industries: Industry[] = [
  { id: 'manufacturing', icon: 'factory' },
  { id: 'medical', icon: 'medical' },
  { id: 'call-centers', icon: 'headset' },
  { id: 'contracting', icon: 'hardHat' },
]

/* ---------------------------------------------------------------- Plans teaser */

// PLACEHOLDER: tier names, inclusions and prices ("Request a quote" until prices are approved).
export type Plan = { id: string; featureCount: number; popular?: boolean; priceFromEgp?: number }

export const plans: Plan[] = [
  { id: 'essential', featureCount: 4 },
  { id: 'core', featureCount: 5, popular: true },
  { id: 'premium', featureCount: 5 },
]

/* ---------------------------------------------------------------- Testimonials */

// PLACEHOLDER: sample quotes written for layout only. Replace with 3–6 real, approved quotes.
export const testimonials = ['t1', 't2', 't3'] as const

/* ---------------------------------------------------------------- Partners */

// PLACEHOLDER: shown as typographic badges until official partner artwork is supplied and
// usage is confirmed with each vendor.
export const partners = [
  'Microsoft',
  'Dell Technologies',
  'Sophos',
  'Fortinet',
  'Kaspersky',
  'Uniview',
  'Hikvision',
  'Grandstream',
  'Odoo',
  'HP',
] as const

/* ---------------------------------------------------------------- Coverage map */

export type City = { id: 'cairo' | 'riyadh' | 'dubai'; lon: number; lat: number; hq?: boolean }

// PLACEHOLDER: Riyadh/Dubai are shown as project + remote coverage — confirm actual presence.
export const cities: City[] = [
  { id: 'cairo', lon: 31.24, lat: 30.04, hq: true },
  { id: 'riyadh', lon: 46.72, lat: 24.71 },
  { id: 'dubai', lon: 55.27, lat: 25.2 },
]

/* ---------------------------------------------------------------- Insights + guides */

// PLACEHOLDER: sample posts and guides (titles only, no articles yet).
export type Post = { id: string; minutes: number; date: string }

export const posts: Post[] = [
  { id: 'email-authentication', minutes: 5, date: '2026-11-24' },
  { id: 'managed-vs-in-house', minutes: 6, date: '2026-11-10' },
  { id: 'ip-camera-questions', minutes: 4, date: '2026-10-27' },
]

export const guides = [
  { id: 'security-checklist', icon: 'shieldCheck' as IconName },
  { id: 'new-office', icon: 'building' as IconName },
]
