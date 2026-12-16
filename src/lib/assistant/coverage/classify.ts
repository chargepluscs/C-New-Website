import type { ToolOutcome } from '../tools'

/**
 * How well the website covered one question. A lookup that returns *something* isn't enough (a
 * search for "CCTV installation" can return a camera product while the site has no installation
 * service), so a short grading call reads the bot's reply and gives the verdict:
 * - answered: the reply answers the question with specific facts
 * - partial:  some relevant facts, but part of what was asked isn't on the website
 * - gap:      the website had nothing for it; the bot pointed the visitor to the team instead
 */
export type Verdict = 'answered' | 'partial' | 'gap'

export type Lookup = { name: string; input: unknown; found: boolean }

/** True when a lookup result holds real website content (not an error or a "nothing found" note). */
export function lookupFound(outcome: ToolOutcome): boolean {
  if (outcome.isError) return false
  let value: unknown
  try {
    value = JSON.parse(outcome.content)
  } catch {
    return false
  }
  if (!value || typeof value !== 'object') return false
  const o = value as Record<string, unknown>
  if (Array.isArray(o.results)) return o.results.length > 0
  if (Array.isArray(o.plans)) return o.plans.length > 0
  if ('note' in o && Object.keys(o).length === 1) return false
  return true
}

export const GRADER_PROMPT = `You grade replies from a company website's assistant. You get a visitor's question and the assistant's reply. Answer with exactly one word:
- answered: the reply directly answers what was asked with specific facts (a yes/no with details, prices, products, plan terms, names).
- partial: the reply gives some relevant facts, but says part of what was asked is not on the website or that it can't confirm it.
- gap: the reply says the information is not on the website (or can't confirm it) and mainly sends the visitor to the team, without answering.`

/** The grader's one-word reply as a verdict; anything unclear counts as partial. */
export function parseVerdict(text: string): Verdict {
  const word = text.trim().toLowerCase().match(/answered|partial|gap/)?.[0]
  return (word as Verdict | undefined) ?? 'partial'
}
