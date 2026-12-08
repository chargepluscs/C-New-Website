/**
 * Internal routes in one place.
 *
 * Phase 1 ships only the homepage, so routes whose pages arrive in Phase 2/3 point at the
 * matching homepage section for now. When a page lands, change its entry here — every link
 * on the site follows. (Target route in the trailing comment.)
 */
export const routes = {
  home: '/',
  services: '/#services', // /services
  service: (_slug: string) => '/#services', // /services/[slug]
  industries: '/#industries', // /industries
  industry: (_slug: string) => '/#industries', // /industries/[slug]
  caseStudies: '/#case-studies', // /case-studies
  caseStudy: (_slug: string) => '/#case-studies', // /case-studies/[slug]
  plans: '/#plans', // /plans
  insights: '/#insights', // /insights
  insight: (_slug: string) => '/#insights', // /insights/[slug]
  resources: '/#insights', // /resources
  healthCheck: '/#health-check', // /it-health-check (Phase 3)
  assessment: '/#get-started', // /free-it-assessment (Phase 3)
  about: '/#results', // /about
  careers: '/#get-started', // /careers
  contact: '/#get-started', // /contact
  privacy: '/', // /privacy
  terms: '/', // /terms
} as const

/**
 * True once a route points at its own page rather than a homepage anchor. "See all"-style
 * links and per-item detail links render only for live routes, so Phase 1 has no links that
 * just jump back to the section they sit in.
 */
export const isLive = (href: string) => !href.startsWith('/#')
