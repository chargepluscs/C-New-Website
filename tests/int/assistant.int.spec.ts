import type Anthropic from '@anthropic-ai/sdk'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { isAllowedHref, ReplyText } from '@/components/assistant/reply-text'
import { lookupFound, parseVerdict } from '@/lib/assistant/coverage/classify'
import { createChat, findChat, newChatKey, recordExchange, tokensUsed, turnsOf } from '@/lib/assistant/chats'
import { saveAssistantLead } from '@/lib/assistant/lead'
import { buildIndex, clearIndexCache, getCompany, getPlans, rankEntries, searchSite } from '@/lib/assistant/lookup'
import { systemPrompt } from '@/lib/assistant/prompt'
import { assistantRequest } from '@/lib/assistant/request'
import { estimateCostUsd, runAssistant, type AssistantEvent } from '@/lib/assistant/run'
import { blocksToPlain, clip, richTextToPlain } from '@/lib/assistant/text'
import { runTool } from '@/lib/assistant/tools'
import config from '@/payload.config'

/**
 * Phase 4: the AI assistant. The model is replaced by a scripted fake, so these tests check our
 * side: lookups return only matching CMS records, the tool loop, the chat log and the lead.
 */

const settings = {
  whatsappUrl: 'https://wa.me/201080855155',
  phones: ['+20 108 085 5155'],
  email: 'info@chargepluscs.com',
  clientPortalUrl: 'https://odoo8.chargepluscs.com',
  officeCities: ['Cairo'],
  extra: '',
}

/** A fake Anthropic client that plays back one scripted response per call. */
function fakeClient(script: { content: Anthropic.ContentBlock[]; stop: Anthropic.StopReason }[]) {
  const calls: Anthropic.MessageCreateParams[] = []
  const client = {
    messages: {
      stream(params: Anthropic.MessageCreateParams) {
        // Snapshot: the loop keeps appending to the same array.
        calls.push(structuredClone(params))
        const step = script[calls.length - 1]
        if (!step) throw new Error('unexpected extra call')
        const events = step.content
          .filter((b): b is Anthropic.TextBlock => b.type === 'text')
          .map((b) => ({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: b.text } }))
        const message = {
          id: `msg_${calls.length}`,
          type: 'message',
          role: 'assistant',
          model: 'claude-haiku-5-5',
          content: step.content,
          stop_reason: step.stop,
          stop_sequence: null,
          usage: { input_tokens: 1000, output_tokens: 100, cache_read_input_tokens: 500, cache_creation_input_tokens: 0 },
        }
        return {
          async *[Symbol.asyncIterator]() {
            yield* events
          },
          finalMessage: async () => message,
        }
      },
    },
  }
  return { client: client as unknown as Pick<Anthropic, 'messages'>, calls }
}

const text = (t: string) => ({ type: 'text', text: t, citations: null }) as Anthropic.TextBlock
const toolUse = (id: string, name: string, input: unknown) =>
  ({ type: 'tool_use', id, name, input, caller: { type: 'direct' } }) as unknown as Anthropic.ToolUseBlock

describe('assistant text helpers', () => {
  it('flattens Lexical rich text to lines', () => {
    const doc = {
      root: {
        type: 'root',
        children: [
          { type: 'heading', children: [{ type: 'text', text: 'Backups' }] },
          { type: 'paragraph', children: [{ type: 'text', text: 'Daily, ' }, { type: 'text', text: 'off-site.' }] },
          { type: 'list', children: [{ type: 'listitem', children: [{ type: 'text', text: 'Tested monthly' }] }] },
        ],
      },
    }
    expect(richTextToPlain(doc)).toBe('Backups\nDaily, off-site.\n- Tested monthly')
    expect(richTextToPlain(null)).toBe('')
  })

  it('takes only the visitor-facing text from page blocks', () => {
    const layout = [
      {
        id: 'a1',
        blockType: 'hero',
        eyebrow: 'Managed IT · Egypt',
        align: 'center',
        href: '/plans',
        image: 12,
        body: { root: { children: [{ type: 'paragraph', children: [{ text: 'We run your IT.' }] }] } },
      },
      { blockType: 'stats', items: [{ value: 120, suffix: '+', label: 'Companies served' }, { value: 8, label: 'Years' }] },
      { blockType: 'cta', title: 'Managed IT · Egypt', url: 'https://wa.me/1' },
    ]
    expect(blocksToPlain(layout).split('\n')).toEqual([
      'Managed IT · Egypt',
      'We run your IT.',
      '120+ Companies served',
      '8 Years',
    ])
    expect(blocksToPlain(null)).toBe('')
  })

  it('clips at a word boundary', () => {
    expect(clip('one two three four', 9)).toBe('one two…')
    expect(clip('short', 10)).toBe('short')
  })

  it('allows only own-site, WhatsApp and help-desk links', () => {
    const allowed = ['https://odoo8.chargepluscs.com', 'https://chargepluscs.com']
    expect(isAllowedHref('/en/plans', allowed)).toBe(true)
    expect(isAllowedHref('https://wa.me/201080855155', allowed)).toBe(true)
    expect(isAllowedHref('https://odoo8.chargepluscs.com/helpdesk', allowed)).toBe(true)
    expect(isAllowedHref('//evil.example', allowed)).toBe(false)
    expect(isAllowedHref('https://evil.example/x', allowed)).toBe(false)
    expect(isAllowedHref('javascript:alert(1)', allowed)).toBe(false)
  })

  it('renders a link wrapped in bold as a bold link', () => {
    const html = renderToStaticMarkup(
      createElement(ReplyText, { text: 'Try the **[Core+ plan](/en/plans)** first.', allowedOrigins: [] }),
    )
    expect(html).toContain('<strong><a')
    expect(html).toContain('href="/en/plans"')
    expect(html).not.toContain('](')
  })
})

describe('coverage report', () => {
  it('tells content found from nothing found', () => {
    expect(lookupFound({ content: JSON.stringify({ results: [{ title: 'x' }] }) })).toBe(true)
    expect(lookupFound({ content: JSON.stringify({ results: [], note: 'Do not guess' }) })).toBe(false)
    expect(lookupFound({ content: JSON.stringify({ url: '/en/plans', plans: [] }) })).toBe(false)
    expect(lookupFound({ content: JSON.stringify({ note: 'No information about the company…' }) })).toBe(false)
    expect(lookupFound({ content: JSON.stringify({ about: 'We run IT', clients: [] }) })).toBe(true)
    expect(lookupFound({ content: 'Not found on the website.', isError: true })).toBe(false)
  })

  it("reads the grader's verdict", () => {
    expect(parseVerdict('answered')).toBe('answered')
    expect(parseVerdict(' Gap.')).toBe('gap')
    expect(parseVerdict('partial')).toBe('partial')
    expect(parseVerdict('not sure')).toBe('partial')
  })
})

describe('chat panel request', () => {
  it("accepts a new chat's first message (key null), as the panel sends it", () => {
    const first = assistantRequest.safeParse({
      key: null,
      message: 'Do you sell used laptops?',
      locale: 'en',
      page: { path: '/en', title: 'Charge+ | Full Stack IT for SMEs in Egypt' },
      turnstileToken: null,
    })
    expect(first.success).toBe(true)
  })

  it('refuses empty or overlong messages, and drops odd page info instead of failing', () => {
    expect(assistantRequest.safeParse({ message: '   ' }).success).toBe(false)
    expect(assistantRequest.safeParse({ message: 'x'.repeat(1001) }).success).toBe(false)
    const odd = assistantRequest.parse({ message: 'hi', locale: 'fr', page: { path: 5 } })
    expect(odd.locale).toBe('en')
    expect(odd.page).toBeUndefined()
  })
})

describe('ranking', () => {
  const entry = (title: string, body: string, type: 'product' | 'service' = 'product') => ({
    type,
    slug: title.toLowerCase().replace(/\s+/g, '-'),
    title,
    summary: body,
    url: `/en/products/${title}`,
    facts: {},
    titleText: title.toLowerCase(),
    text: `${title} ${body}`.toLowerCase(),
  })
  const entries = [
    entry('Dell Latitude 5420', 'used laptop core i5 16gb'),
    entry('HP EliteBook 840', 'used laptop core i7'),
    entry('Hikvision camera', 'cctv 4mp'),
    entry('Network cabling', 'structured cabling for offices', 'service'),
  ]

  it('puts title matches and full matches first, drops non-matches, never returns search text', () => {
    const hits = rankEntries(entries, 'laptop i7')
    expect(hits.map((h) => h.title)).toEqual(['HP EliteBook 840', 'Dell Latitude 5420'])
    expect(hits[0]).not.toHaveProperty('text')
    expect(rankEntries(entries, 'what is the weather')).toEqual([])
  })

  it('filters by type and caps the count', () => {
    expect(rankEntries(entries, 'cabling', { type: 'product' })).toEqual([])
    expect(rankEntries(entries, 'laptop', { limit: 1 })).toHaveLength(1)
  })
})

describe('with the CMS', () => {
  let payload: Payload

  beforeAll(async () => {
    payload = await getPayload({ config })
    clearIndexCache()
  })

  afterAll(async () => {
    await payload.delete({
      collection: 'leads',
      where: { name: { equals: 'Assistant Test Lead' } },
      overrideAccess: true,
    })
    await payload.delete({
      collection: 'assistant-chats',
      where: { firstQuestion: { like: 'TEST:' } },
      overrideAccess: true,
    })
    await payload.delete({ collection: 'team', where: { name: { equals: 'TEST Assistant Member' } }, overrideAccess: true })
  })

  it('searches published, non-placeholder content and returns at most 5 short hits with links', async () => {
    const index = await buildIndex('en')
    const product = index.find((e) => e.type === 'product')
    expect(product, 'local database has products').toBeTruthy()
    const word = product!.title.split(' ')[0]!
    const { results } = await searchSite('en', word)
    expect(results.length).toBeGreaterThan(0)
    expect(results.length).toBeLessThanOrEqual(5)
    for (const r of results) {
      expect(r.summary.length).toBeLessThanOrEqual(261)
      if (r.url) expect(r.url).toMatch(/^\/en\//)
    }
    const none = await searchSite('en', 'zzqx-nothing-like-this')
    expect(none.results).toEqual([])
    expect(none.note).toMatch(/Do not guess/)
  })

  it('returns the plans with prices', async () => {
    const plans = await getPlans('en')
    expect(plans.url).toBe('/en/plans')
    for (const p of plans.plans) expect(p.priceFrom).toBeTruthy()
  })

  it('describes the company from real content only, never placeholder records', async () => {
    const placeholderNames = (
      await payload.find({ collection: 'team', where: { isPlaceholder: { equals: true } }, limit: 50, depth: 0 })
    ).docs.map((m) => m.name)
    await payload.create({
      collection: 'team',
      data: { name: 'TEST Assistant Member', role: 'Network engineer', slug: 'test-assistant-member', isPlaceholder: false },
      overrideAccess: true,
    })
    const company = await getCompany('en')
    expect('team' in company && company.team).toContain('TEST Assistant Member, Network engineer')
    const team = 'team' in company ? company.team : []
    for (const name of placeholderNames) expect(team.join('|')).not.toContain(name)
    expect(JSON.stringify(company).length).toBeLessThan(8000)
    const out = await runTool('get_company', {}, { locale: 'en', leadSaved: false, saveLead: async () => ({ leadId: 0 }) })
    expect(out.isError).toBeFalsy()
    expect(JSON.parse(out.content)).toBeTruthy()
  })

  it('runs the tool loop: search, then answer; only the matching records reach the model', async () => {
    const { client, calls } = fakeClient([
      { content: [toolUse('t1', 'search_site', { query: 'zzqx-nothing-like-this' })], stop: 'tool_use' },
      { content: [text("I couldn't find that on our site. Want to [talk on WhatsApp](https://wa.me/201080855155)?")], stop: 'end_turn' },
    ])
    const events: AssistantEvent[] = []
    const run = runAssistant({
      client,
      locale: 'en',
      history: [{ role: 'user', text: 'Do you sell zzqx?' }],
      settings,
      page: { path: '/en/products', title: 'Products' },
      tools: { leadSaved: false, saveLead: async () => ({ leadId: 0 }) },
    })
    let step = await run.next()
    while (!step.done) {
      events.push(step.value)
      step = await run.next()
    }
    expect(events[0]).toEqual({ type: 'tool', name: 'search_site' })
    expect(step.value.stop).toBe('done')
    expect(step.value.text).toMatch(/WhatsApp/)
    expect(step.value.usage).toEqual({ input: 2000, output: 200, cacheRead: 1000, cacheWrite: 0 })

    // First call: no site data at all, only the instructions, the page and the question.
    expect(JSON.stringify(calls[0]!.messages)).not.toMatch(/products|plans/i)
    expect(calls[0]!.model).toBe('claude-haiku-5-5')
    expect(calls[0]!.output_config).toEqual({ effort: 'low' })
    // Second call: the tool result is exactly what search_site returned.
    const toolResult = (calls[1]!.messages.at(-1)!.content as Anthropic.ToolResultBlockParam[])[0]!
    expect(JSON.parse(toolResult.content as string)).toEqual(await searchSite('en', 'zzqx-nothing-like-this'))
  })

  it('stops after the step limit', async () => {
    const loop = Array.from({ length: 5 }, (_, i) => ({
      content: [toolUse(`t${i}`, 'get_plans', {})],
      stop: 'tool_use' as const,
    }))
    const { client, calls } = fakeClient(loop)
    const run = runAssistant({
      client,
      locale: 'en',
      history: [{ role: 'user', text: 'plans?' }],
      settings,
      page: null,
      tools: { leadSaved: false, saveLead: async () => ({ leadId: 0 }) },
    })
    let step = await run.next()
    while (!step.done) step = await run.next()
    expect(step.value.stop).toBe('steps')
    expect(calls).toHaveLength(5)
  })

  it('checks tool inputs before running them', async () => {
    const ctx = { locale: 'en', leadSaved: false, saveLead: async () => ({ leadId: 1 }) }
    expect((await runTool('search_site', { query: '' }, ctx)).isError).toBe(true)
    expect((await runTool('get_details', { type: 'product', slug: 'no-such-product-zz' }, ctx)).isError).toBe(true)
    expect((await runTool('save_lead', { name: 'Ali', phone: '12345', need: 'quote' }, ctx)).content).toMatch(/not valid/)
    expect((await runTool('nope', {}, ctx)).isError).toBe(true)
    const once = await runTool('save_lead', { name: 'Ali', phone: '01001234567', need: 'quote' }, ctx)
    expect(once.leadId).toBe(1)
    expect((await runTool('save_lead', {}, { ...ctx, leadSaved: true })).content).toMatch(/Already sent/)
  })

  it('keeps the chat on the server, adds up tokens, and links the lead', async () => {
    const key = newChatKey()
    const chat = await createChat(payload, key, { locale: 'en', pageUrl: 'http://localhost/en', ipCountry: null })
    expect((await findChat(payload, key))?.id).toBe(chat.id)
    expect(await findChat(payload, newChatKey())).toBeNull()

    const { leadId } = await saveAssistantLead(
      payload,
      { name: 'Assistant Test Lead', phone: '+201001234567', need: 'A quote for 10 laptops' },
      { locale: 'en', pageUrl: 'http://localhost/en', ip: null, ipCountry: null, emailVerified: false },
      chat.id,
    )
    const lead = await payload.findByID({ collection: 'leads', id: leadId, overrideAccess: true })
    expect(lead.source).toBe('assistant')
    expect(lead.message).toContain(`/admin/collections/assistant-chats/${chat.id}`)

    const usage = { input: 1200, output: 300, cacheRead: 800, cacheWrite: 0 }
    await recordExchange(payload, chat, {
      question: 'TEST: laptops?',
      answer: 'Yes.',
      usage,
      costUsd: estimateCostUsd(usage, 'claude-haiku-5-5'),
      leadId,
    })
    const saved = (await findChat(payload, key))!
    expect(turnsOf(saved).map((t) => t.role)).toEqual(['user', 'assistant'])
    expect(saved.turns).toBe(1)
    expect(tokensUsed(saved)).toBe(2300)
    expect(saved.costUsd).toBeCloseTo((1200 * 0.1 + 800 * 0.01 + 300 * 0.5) / 1e6, 9)
    expect(typeof saved.lead === 'object' ? saved.lead?.id : saved.lead).toBe(leadId)
  })

  it('builds a stable, cacheable prompt with the page after it', () => {
    const a = systemPrompt('en', settings, { path: '/en/plans', title: 'Plans' })
    const b = systemPrompt('en', settings, { path: '/en/products', title: 'Products' })
    expect(a[0]).toEqual(b[0])
    expect(a[0]!.cache_control).toEqual({ type: 'ephemeral' })
    expect(a[1]!.text).toContain('/en/plans')
    expect(systemPrompt('ar', settings, null)[0]!.text).toContain('/ar/free-it-assessment')
  })
})
