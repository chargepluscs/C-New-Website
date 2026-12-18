import type { Block, Field } from 'payload'

import { hrefField, iconField, sectionHeaderFields } from '../fields'

/**
 * Page-builder blocks. Each block renders a Phase 1 section component (see
 * src/components/blocks/render-blocks.tsx). Section headings are optional: empty fields fall
 * back to the default copy in messages/{en,ar}.json. List sections (services, case studies…)
 * read their items from the matching collection.
 */

const block = (slug: string, label: string, fields: Field[]): Block => ({
  slug,
  interfaceName: `${slug.charAt(0).toUpperCase()}${slug.slice(1)}Block`,
  labels: { singular: label, plural: label },
  fields,
})

const cta = (name: string, label: string): Field => ({
  name,
  type: 'group',
  label,
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'label', type: 'text', localized: true },
        hrefField('href'),
      ],
    },
  ],
})

export const HeroBlock = block('hero', 'Home hero', [
  { name: 'eyebrow', type: 'text', localized: true },
  { name: 'headline', type: 'text', localized: true, admin: { description: 'e.g. "Full stack IT"' } },
  {
    type: 'row',
    fields: [
      { name: 'typedPrefix', type: 'text', localized: true, admin: { description: 'e.g. "for your"' } },
      {
        name: 'srWords',
        type: 'text',
        localized: true,
        admin: { description: 'The typed line as one sentence, for screen readers' },
      },
    ],
  },
  {
    name: 'words',
    type: 'array',
    labels: { singular: 'Word', plural: 'Typed words' },
    fields: [{ name: 'word', type: 'text', required: true, localized: true }],
  },
  { name: 'accent', type: 'text', localized: true },
  { name: 'body', type: 'textarea', localized: true },
  {
    name: 'trustCount',
    type: 'number',
    admin: { description: '"Trusted by {count}+ companies"' },
  },
])

export const PageHeroBlock = block('pageHero', 'Page hero', [
  { name: 'eyebrow', type: 'text', localized: true },
  {
    type: 'row',
    fields: [
      { name: 'lead', type: 'text', required: true, localized: true },
      { name: 'accent', type: 'text', localized: true },
    ],
  },
  { name: 'lede', type: 'textarea', localized: true },
  {
    name: 'showWhatsApp',
    type: 'checkbox',
    defaultValue: true,
    label: 'Show the WhatsApp button',
  },
  cta('secondary', 'Second button'),
])

export const ClientLogosBlock = block('clientLogos', 'Client logos', [
  { name: 'label', type: 'text', localized: true },
])

export const IntentsBlock = block('intents', '"What do you need?" cards', [
  ...sectionHeaderFields,
  {
    name: 'items',
    type: 'array',
    labels: { singular: 'Card', plural: 'Cards' },
    fields: [
      {
        type: 'row',
        fields: [iconField(true), hrefField('href', true)],
      },
      { name: 'title', type: 'text', required: true, localized: true },
      { name: 'body', type: 'textarea', localized: true },
      { name: 'cta', type: 'text', localized: true },
    ],
  },
])

export const ServicesBlock = block('services', 'Services grid', [...sectionHeaderFields])

export const StatsBlock = block('stats', 'Numbers (counters)', [
  ...sectionHeaderFields,
  {
    name: 'items',
    type: 'array',
    labels: { singular: 'Number', plural: 'Numbers' },
    fields: [
      {
        type: 'row',
        fields: [
          { name: 'value', type: 'number', required: true },
          { name: 'decimals', type: 'number', defaultValue: 0, min: 0, max: 2 },
          { name: 'suffix', type: 'text', localized: true, admin: { description: 'e.g. "+" or "%"' } },
        ],
      },
      { name: 'label', type: 'text', required: true, localized: true },
    ],
  },
])

export const CaseStudiesBlock = block('caseStudies', 'Case studies carousel', [
  ...sectionHeaderFields,
  {
    name: 'items',
    type: 'relationship',
    relationTo: 'case-studies',
    hasMany: true,
    admin: { description: 'Leave empty to show the featured case studies.' },
  },
])

export const IndustriesBlock = block('industries', 'Industries', [...sectionHeaderFields])

export const PlansBlock = block('plans', 'Plans teaser', [
  ...sectionHeaderFields,
  { name: 'showCompareLink', type: 'checkbox', defaultValue: true },
])

export const HealthCheckBlock = block('healthCheck', 'IT health-check call-out', [
  ...sectionHeaderFields,
])

export const TestimonialsBlock = block('testimonials', 'Testimonials', [...sectionHeaderFields])

export const PartnersBlock = block('partners', 'Partners & certifications', [...sectionHeaderFields])

export const CoverageBlock = block('coverage', 'Coverage map (offices)', [...sectionHeaderFields])

export const InsightsBlock = block('insights', 'Latest insights + guides', [
  ...sectionHeaderFields,
  { name: 'showGuides', type: 'checkbox', defaultValue: true },
])

export const VideosBlock = block('videos', 'Latest videos (YouTube)', [...sectionHeaderFields])

export const DprsBlock = block('dprs', 'DPRS spotlight', [
  ...sectionHeaderFields,
  {
    name: 'points',
    type: 'array',
    labels: { singular: 'Point', plural: 'Points' },
    admin: { description: 'Leave empty for the default three points.' },
    fields: [{ name: 'text', type: 'text', required: true, localized: true }],
  },
  {
    name: 'screenshot',
    type: 'upload',
    relationTo: 'media',
    admin: {
      description:
        'Optional real DPRS screenshot (English UI). Use the demo tenant only, never real client data. Empty = illustrated dashboard.',
    },
  },
  {
    name: 'screenshotAr',
    type: 'upload',
    relationTo: 'media',
    label: 'Screenshot (Arabic)',
    admin: {
      description: 'The same screen in Arabic, shown on Arabic pages. Empty = the English screenshot.',
    },
  },
  {
    name: 'showPageLink',
    type: 'checkbox',
    defaultValue: true,
    label: 'Show the "Explore DPRS" button (untick on the DPRS page itself)',
  },
])

export const FeaturesBlock = block('features', 'Feature grid (icon cards)', [
  ...sectionHeaderFields,
  {
    type: 'row',
    fields: [
      {
        name: 'tone',
        type: 'select',
        defaultValue: 'light',
        options: [
          { label: 'White', value: 'light' },
          { label: 'Mint', value: 'mint' },
          { label: 'Dark', value: 'deep' },
        ],
      },
      {
        name: 'anchor',
        type: 'text',
        admin: { description: 'Optional section id for links, e.g. "portal" (→ #portal)' },
      },
    ],
  },
  {
    name: 'items',
    type: 'array',
    labels: { singular: 'Card', plural: 'Cards' },
    fields: [
      iconField(true),
      { name: 'title', type: 'text', required: true, localized: true },
      { name: 'body', type: 'textarea', localized: true },
    ],
  },
])

export const TourBlock = block('tour', 'Screenshot tour (tabs)', [
  ...sectionHeaderFields,
  {
    name: 'anchor',
    type: 'text',
    admin: { description: 'Optional section id for links (default "tour" → #tour)' },
  },
  {
    name: 'items',
    type: 'array',
    labels: { singular: 'Screen', plural: 'Screens' },
    admin: { description: 'Use demo data only, never real client data.' },
    fields: [
      { name: 'title', type: 'text', required: true, localized: true },
      { name: 'body', type: 'textarea', localized: true },
      {
        type: 'row',
        fields: [
          { name: 'image', type: 'upload', relationTo: 'media', required: true, label: 'Screenshot (English)' },
          {
            name: 'imageAr',
            type: 'upload',
            relationTo: 'media',
            label: 'Screenshot (Arabic)',
            admin: { description: 'Empty = the English one' },
          },
        ],
      },
    ],
  },
])

export const CtaBlock = block('cta', 'Closing call to action', [
  {
    type: 'row',
    fields: [
      { name: 'lead', type: 'text', localized: true },
      { name: 'accent', type: 'text', localized: true },
    ],
  },
  { name: 'body', type: 'textarea', localized: true },
])

export const ContentBlock = block('content', 'Text (rich text)', [
  ...sectionHeaderFields,
  { name: 'body', type: 'richText', localized: true },
  {
    name: 'tone',
    type: 'select',
    defaultValue: 'light',
    options: [
      { label: 'White', value: 'light' },
      { label: 'Mint', value: 'mint' },
    ],
  },
])

export const FaqBlock = block('faq', 'FAQ', [
  ...sectionHeaderFields,
  {
    name: 'topic',
    type: 'select',
    defaultValue: 'general',
    options: [
      { label: 'General', value: 'general' },
      { label: 'Plans & pricing', value: 'plans' },
      { label: 'Services', value: 'services' },
      { label: 'Products', value: 'products' },
      { label: 'Careers', value: 'careers' },
      { label: 'DPRS', value: 'dprs' },
    ],
  },
])

export const TeamBlock = block('team', 'Team', [...sectionHeaderFields])

export const JobsBlock = block('jobs', 'Open roles', [...sectionHeaderFields])

export const ContactBlock = block('contact', 'Contact details & offices', [...sectionHeaderFields])

export const ContactFormBlock = block('contactForm', 'Contact form', [...sectionHeaderFields])

export const pageBlocks: Block[] = [
  HeroBlock,
  PageHeroBlock,
  ClientLogosBlock,
  IntentsBlock,
  ServicesBlock,
  StatsBlock,
  CaseStudiesBlock,
  IndustriesBlock,
  PlansBlock,
  HealthCheckBlock,
  DprsBlock,
  FeaturesBlock,
  TourBlock,
  TestimonialsBlock,
  PartnersBlock,
  CoverageBlock,
  InsightsBlock,
  VideosBlock,
  CtaBlock,
  ContentBlock,
  FaqBlock,
  TeamBlock,
  JobsBlock,
  ContactBlock,
  ContactFormBlock,
]
