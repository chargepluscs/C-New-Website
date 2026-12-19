/**
 * Internal routes in one place. Routes still waiting for their Phase 3 page point at the
 * matching homepage section; `isLive` hides "see all" links to those.
 */
export const routes = {
  home: '/',
  services: '/services',
  service: (slug: string) => `/services/${slug}`,
  /** No industry pages any more: an industry is a filter on the case studies list. */
  industries: '/case-studies',
  industry: (slug: string) => `/case-studies?industry=${encodeURIComponent(slug)}`,
  caseStudies: '/case-studies',
  caseStudy: (slug: string) => `/case-studies/${slug}`,
  plans: '/plans',
  /** DPRS, Charge+'s client-visibility platform (a CMS page, slug "dprs"). */
  dprs: '/dprs',
  products: '/products',
  product: (slug: string) => `/products/${slug}`,
  productCategory: (slug: string) => `/products/category/${slug}`,
  /** Software Integrated Solutions: Charge+ systems, client websites and integrations. */
  software: '/software',
  softwareItem: (slug: string) => `/software/${slug}`,
  insights: '/insights',
  videos: '/videos',
  insight: (slug: string) => `/insights/${slug}`,
  resources: '/#insights', // /resources (Phase 3: gated guides)
  healthCheck: '/it-health-check',
  assessment: '/free-it-assessment',
  about: '/about',
  careers: '/careers',
  contact: '/contact',
  /** "Coming soon" page, used while Site settings → Client portal URL is empty. */
  clientPortal: '/client-portal',
  privacy: '/privacy',
  terms: '/terms',
} as const

/**
 * True once a route points at its own page rather than a homepage anchor. "See all"-style
 * links render only for live routes, so no link just jumps back to the section it sits in.
 */
export const isLive = (href: string) => !href.startsWith('/#')

/** External (absolute) URL? */
export const isExternal = (href: string) => /^https?:\/\//.test(href)

/** A route with its locale prefix (/en/…); full URLs pass through. For places outside the locale-aware Link. */
export const localizedHref = (locale: string, href: string) => (isExternal(href) ? href : `/${locale}${href}`)

/** Link to the careers page (any locale prefix, anchor or query), hidden while careers is off. */
export const isCareersHref = (href: string) =>
  /^(?:\/(?:en|ar))?\/careers(?:[/?#]|$)/.test(href.replace(/^https?:\/\/[^/]+/, ''))

/** Links to /videos are hidden while SiteSettings → YouTube is switched off. */
export const isVideosHref = (href: string) =>
  /^(?:\/(?:en|ar))?\/videos(?:[/?#]|$)/.test(href.replace(/^https?:\/\/[^/]+/, ''))
