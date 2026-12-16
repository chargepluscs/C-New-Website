import Anthropic from '@anthropic-ai/sdk'

import { systemPrompt, type PageContext, type PromptSettings } from './prompt'
import { runTool, type ToolContext, type ToolOutcome, toolDefinitions } from './tools'

/**
 * One assistant reply: stream Haiku's answer, run the tools it asks for (lookups over the CMS),
 * and repeat until it answers. Yields events for the browser as they happen.
 */

export const DEFAULT_MODEL = 'claude-haiku-5-5'
/** Lookups allowed for one reply; a reply that needs more is cut short. */
const MAX_STEPS = 5
const MAX_TOKENS = 2048

export type ChatTurn = { role: 'user' | 'assistant'; text: string }

export type Usage = { input: number; output: number; cacheRead: number; cacheWrite: number }

export type AssistantEvent =
  | { type: 'text'; text: string }
  | { type: 'tool'; name: string }
  | { type: 'lead'; leadId: number }

export type RunResult = { text: string; usage: Usage; stop: 'done' | 'refusal' | 'steps' | 'max_tokens' }

export type RunOptions = {
  locale: string
  history: ChatTurn[]
  settings: PromptSettings
  page: PageContext | null
  tools: Omit<ToolContext, 'locale'>
  client?: Pick<Anthropic, 'messages'>
  model?: string
  signal?: AbortSignal
  /** Sees every lookup and its result (the coverage report uses it). */
  onToolResult?: (name: string, input: unknown, outcome: ToolOutcome) => void
}

let sharedClient: Anthropic | null = null
const defaultClient = () => (sharedClient ??= new Anthropic({ maxRetries: 2, timeout: 60_000 }))

export function assistantModel() {
  return process.env.ANTHROPIC_MODEL?.trim() || DEFAULT_MODEL
}

export async function* runAssistant(opts: RunOptions): AsyncGenerator<AssistantEvent, RunResult> {
  const client = opts.client ?? defaultClient()
  const model = opts.model ?? assistantModel()
  const system = systemPrompt(opts.locale, opts.settings, opts.page)
  const messages: Anthropic.MessageParam[] = opts.history.map((t) => ({ role: t.role, content: t.text }))
  const usage: Usage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }
  const ctx: ToolContext = { locale: opts.locale, ...opts.tools }
  let text = ''

  for (let step = 0; step < MAX_STEPS; step++) {
    const stream = client.messages.stream(
      {
        model,
        max_tokens: MAX_TOKENS,
        output_config: { effort: 'low' },
        system,
        tools: toolDefinitions,
        messages,
      },
      { signal: opts.signal },
    )
    for await (const event of stream) {
      if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
        text += event.delta.text
        yield { type: 'text', text: event.delta.text }
      }
    }
    const message = await stream.finalMessage()
    usage.input += message.usage.input_tokens
    usage.output += message.usage.output_tokens
    usage.cacheRead += message.usage.cache_read_input_tokens ?? 0
    usage.cacheWrite += message.usage.cache_creation_input_tokens ?? 0

    if (message.stop_reason === 'refusal') return { text, usage, stop: 'refusal' }
    const toolUses = message.content.filter((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use')
    if (!toolUses.length) {
      return { text, usage, stop: message.stop_reason === 'max_tokens' ? 'max_tokens' : 'done' }
    }
    // A tool input cut off at max_tokens may look valid: don't run it.
    if (message.stop_reason === 'max_tokens') return { text, usage, stop: 'max_tokens' }

    messages.push({ role: 'assistant', content: message.content })
    const results: Anthropic.ToolResultBlockParam[] = []
    for (const use of toolUses) {
      yield { type: 'tool', name: use.name }
      let outcome: ToolOutcome
      try {
        outcome = await runTool(use.name, use.input, ctx)
      } catch {
        outcome = { content: 'The lookup failed. Apologise and offer WhatsApp.', isError: true }
      }
      opts.onToolResult?.(use.name, use.input, outcome)
      if (outcome.leadId) {
        ctx.leadSaved = true
        yield { type: 'lead', leadId: outcome.leadId }
      }
      results.push({
        type: 'tool_result',
        tool_use_id: use.id,
        content: outcome.content,
        ...(outcome.isError ? { is_error: true } : {}),
      })
    }
    messages.push({ role: 'user', content: results })
    // Keep the streamed text readable when the model says something before and after a lookup.
    if (text && !/\s$/.test(text)) {
      text += '\n\n'
      yield { type: 'text', text: '\n\n' }
    }
  }
  return { text, usage, stop: 'steps' }
}

/** Rough cost in US dollars for the usage (list prices per million tokens, Nov 2026). */
const PRICES: Record<string, { in: number; out: number }> = {
  'claude-haiku-5-5': { in: 0.1, out: 0.5 },
  'claude-sonnet-5-5': { in: 2, out: 10 },
  'claude-opus-5-5': { in: 4, out: 20 },
}

export function estimateCostUsd(u: Usage, model = assistantModel()): number {
  const p = PRICES[model] ?? PRICES[DEFAULT_MODEL]
  const usd = (u.input * p.in + u.cacheWrite * p.in * 1.25 + u.cacheRead * p.in * 0.1 + u.output * p.out) / 1e6
  return Math.round(usd * 1e6) / 1e6
}
