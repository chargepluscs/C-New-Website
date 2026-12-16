import type Anthropic from '@anthropic-ai/sdk'
import { z } from 'zod'

import { normalizePhone } from '@/lib/forms/phone'

import { getCompany, getDetails, getPlans, RECORD_TYPES, searchSite } from './lookup'

/**
 * The tools Haiku may call. Each returns a small JSON result built from the CMS; inputs come from
 * the model, so every one is checked with Zod before it runs.
 */

const DETAIL_TYPES = ['product', 'service', 'case-study', 'insight'] as const

export const toolDefinitions: Anthropic.Tool[] = [
  {
    name: 'search_site',
    description:
      'Search the Charge+ website (products, services, case studies, insight articles, FAQs). Returns up to 5 short matches with links. Use it before answering any question about what Charge+ offers, sells or has done. Search in the language of the content you need; short keyword queries work best (e.g. "dell laptop i7", "network cabling", "كاميرات مراقبة").',
    eager_input_streaming: true,
    input_schema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'A few keywords.' },
        type: {
          type: 'string',
          enum: [...RECORD_TYPES],
          description: 'Only this kind of record (optional).',
        },
      },
      required: ['query'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_details',
    description:
      'Full details of one product, service, case study or insight article found with search_site (use its type and slug). Only call it when the visitor wants more than the search summary.',
    eager_input_streaming: true,
    input_schema: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: [...DETAIL_TYPES] },
        slug: { type: 'string' },
      },
      required: ['type', 'slug'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_plans',
    description:
      'The Charge+ managed IT support plans: monthly prices, who each plan suits and what it includes. Use it for any question about plans, support contracts or support pricing.',
    input_schema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'get_company',
    description:
      'About Charge+ itself: who the company is and its story, clients it has worked with, vendor partners and certifications, the team, what clients say, and the industries it serves. Use it for questions about the company rather than a specific product, service or plan.',
    input_schema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'save_lead',
    description:
      "Send the visitor's contact details to the Charge+ sales team so they call back. Only use it after the visitor has given their name and phone number and agreed to be contacted. Never invent or guess any field.",
    eager_input_streaming: true,
    input_schema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        phone: { type: 'string' },
        company: { type: 'string' },
        email: { type: 'string' },
        need: { type: 'string', description: 'One or two sentences: what the visitor needs, in their words.' },
      },
      required: ['name', 'phone', 'need'],
      additionalProperties: false,
    },
  },
]

const searchInput = z.object({ query: z.string().trim().min(1).max(200), type: z.enum(RECORD_TYPES).optional() })
const detailsInput = z.object({ type: z.enum(DETAIL_TYPES), slug: z.string().trim().min(1).max(200) })

export const leadInput = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(5).max(40),
  company: z.string().trim().max(160).optional(),
  email: z.email().max(200).optional().or(z.literal('').transform(() => undefined)),
  need: z.string().trim().min(2).max(1000),
})
export type LeadInput = z.infer<typeof leadInput>

/** Saves the lead (src/lib/assistant/lead.ts); passed in so this file stays free of the database. */
export type SaveLead = (lead: LeadInput & { phone: string }) => Promise<{ leadId: number }>

export type ToolContext = { locale: string; saveLead: SaveLead; leadSaved: boolean }

export type ToolOutcome = { content: string; isError?: boolean; leadId?: number }

const json = (value: unknown): ToolOutcome => ({ content: JSON.stringify(value) })
const error = (message: string): ToolOutcome => ({ content: message, isError: true })

export async function runTool(name: string, input: unknown, ctx: ToolContext): Promise<ToolOutcome> {
  switch (name) {
    case 'search_site': {
      const p = searchInput.safeParse(input)
      if (!p.success) return error('Invalid input: give a short "query".')
      return json(await searchSite(ctx.locale, p.data.query, p.data.type))
    }
    case 'get_details': {
      const p = detailsInput.safeParse(input)
      if (!p.success) return error('Invalid input: give "type" and "slug" from search_site.')
      const found = await getDetails(ctx.locale, p.data.type, p.data.slug)
      return found ? json(found) : error('Not found on the website. Use search_site to find the right slug.')
    }
    case 'get_plans':
      return json(await getPlans(ctx.locale))
    case 'get_company':
      return json(await getCompany(ctx.locale))
    case 'save_lead': {
      if (ctx.leadSaved) return json({ saved: true, note: 'Already sent in this chat; do not send again.' })
      const p = leadInput.safeParse(input)
      if (!p.success) return error('Missing or invalid details: ask the visitor for their name and phone number.')
      const phone = normalizePhone(p.data.phone)
      if (!phone) return error('That phone number is not valid. Ask the visitor to check it.')
      const { leadId } = await ctx.saveLead({ ...p.data, phone })
      return { ...json({ saved: true, note: 'The sales team will call back within one working day.' }), leadId }
    }
    default:
      return error(`Unknown tool ${name}.`)
  }
}
