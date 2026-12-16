/**
 * Coverage report for the AI assistant: asks it the questions in ./questions.ts, with the real
 * model and the real CMS, and writes which ones the website could answer.
 *
 *   npm run assistant:coverage                 all questions
 *   npm run assistant:coverage -- --locale=ar  Arabic ones only
 *   npm run assistant:coverage -- --limit=5    the first five
 *
 * Needs ANTHROPIC_API_KEY. Costs a few cents per run (it prints the total). Nothing is saved to
 * the database: no chats, no leads. The report goes to reports/assistant-coverage.md (git-ignored).
 */
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

import Anthropic from '@anthropic-ai/sdk'
import { getPayload } from 'payload'

import config from '@/payload.config'
import { localizedHref, routes } from '@/lib/routes'
import { site, whatsappHref } from '@/lib/site'

import { clearIndexCache } from '../lookup'
import type { PromptSettings } from '../prompt'
import { assistantModel, estimateCostUsd, runAssistant, type Usage } from '../run'
import { GRADER_PROMPT, type Lookup, lookupFound, parseVerdict, type Verdict } from './classify'
import { type CoverageQuestion, coverageQuestions } from './questions'

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1]

type Row = CoverageQuestion & { verdict: Verdict; lookups: Lookup[]; reply: string; usage: Usage; stop: string }

const client = new Anthropic({ maxRetries: 3 })
const ZERO: Usage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }

/** One short call: did the reply answer the question from website facts? */
async function grade(q: CoverageQuestion, reply: string, model: string): Promise<{ verdict: Verdict; usage: Usage }> {
  const res = await client.messages.create({
    model,
    max_tokens: 20,
    output_config: { effort: 'low' },
    system: GRADER_PROMPT,
    messages: [{ role: 'user', content: `Question: ${q.q}\n\nReply: ${reply}` }],
  })
  const text = res.content.map((b) => (b.type === 'text' ? b.text : '')).join('')
  return { verdict: parseVerdict(text), usage: { ...ZERO, input: res.usage.input_tokens, output: res.usage.output_tokens } }
}

async function promptSettings(locale: 'en' | 'ar'): Promise<PromptSettings> {
  const payload = await getPayload({ config })
  const doc = await payload.findGlobal({ slug: 'site-settings', locale, depth: 0 })
  const phones = (doc.phones ?? []).map((p) => p.number).filter(Boolean) as string[]
  return {
    whatsappUrl: whatsappHref(undefined, doc.whatsapp?.egypt || site.whatsappNumber),
    phones: phones.length ? phones : [...site.phones],
    email: doc.email || site.email,
    clientPortalUrl: localizedHref(locale, doc.clientPortalUrl || site.clientPortalUrl || routes.clientPortal),
    officeCities: (doc.offices ?? []).map((o) => o.city).filter(Boolean) as string[],
    extra: doc.assistant?.instructions ?? '',
  }
}

async function ask(q: CoverageQuestion, settings: PromptSettings, model: string): Promise<Row> {
  const lookups: Lookup[] = []
  const run = runAssistant({
    locale: q.locale,
    history: [{ role: 'user', text: q.q }],
    settings,
    page: null,
    tools: { leadSaved: false, saveLead: async () => ({ leadId: 0 }) },
    onToolResult: (name, input, outcome) => lookups.push({ name, input, found: lookupFound(outcome) }),
  })
  let step = await run.next()
  while (!step.done) step = await run.next()
  const { text, usage, stop } = step.value
  const reply = text.trim()
  const g = await grade(q, reply, model)
  const total: Usage = { ...usage, input: usage.input + g.usage.input, output: usage.output + g.usage.output }
  return { ...q, verdict: g.verdict, lookups, reply, usage: total, stop }
}

const MARK: Record<Verdict, string> = { answered: '✅', partial: '🟡', gap: '❌' }
const ORDER: Verdict[] = ['gap', 'partial', 'answered']

function report(rows: Row[], model: string, costUsd: number): string {
  const count = (v: Verdict) => rows.filter((r) => r.verdict === v).length
  const byTopic = [...new Set(rows.map((r) => r.topic))].map((topic) => {
    const t = rows.filter((r) => r.topic === topic)
    const n = (v: Verdict) => t.filter((r) => r.verdict === v).length
    return `| ${topic} | ${n('answered')} | ${n('partial')} | ${n('gap')} |`
  })
  const lookupText = (l: Lookup) => {
    const input = l.input && typeof l.input === 'object' ? Object.values(l.input).join(', ') : ''
    return `${l.found ? '' : '✗ '}${l.name}${input ? ` (${input})` : ''}`
  }
  const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ')
  const lines = [
    '# AI assistant coverage report',
    '',
    `${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC · model ${model} · ${rows.length} questions · cost about $${costUsd.toFixed(4)}`,
    '',
    `- ✅ **${count('answered')}** answered`,
    `- 🟡 **${count('partial')}** partly answered: part of what was asked isn't on the website`,
    `- ❌ **${count('gap')}** gaps: the website has nothing for it, so the bot sent the visitor to the team`,
    '',
    '| Topic | ✅ | 🟡 | ❌ |',
    '|---|---|---|---|',
    ...byTopic,
    '',
    'Lookups: a ✗ means it found nothing; "none" means the bot answered from its built-in contact details. Placeholder content never counts: untick "PLACEHOLDER content" on real records.',
    '',
    '| | Question | Lookups | Reply |',
    '|---|---|---|---|',
    ...[...rows]
      .sort((a, b) => ORDER.indexOf(a.verdict) - ORDER.indexOf(b.verdict))
      .map(
        (r) =>
          `| ${MARK[r.verdict]} | ${cell(r.q)} | ${cell(r.lookups.map(lookupText).join('; ') || 'none')} | ${cell(r.reply.slice(0, 300))}${r.reply.length > 300 ? '…' : ''} |`,
      ),
    '',
  ]
  return lines.join('\n')
}

async function main() {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY is not set (add it to .env).')
  const locale = arg('locale')
  const limit = Number(arg('limit')) || undefined
  const questions = coverageQuestions.filter((q) => !locale || q.locale === locale).slice(0, limit)
  const model = assistantModel()
  clearIndexCache()
  const settings = { en: await promptSettings('en'), ar: await promptSettings('ar') }

  console.log(`Asking ${questions.length} questions with ${model}…`)
  const rows: Row[] = []
  // A few at a time: quick, and well inside the API's rate limits.
  for (let i = 0; i < questions.length; i += 3) {
    const batch = await Promise.all(questions.slice(i, i + 3).map((q) => ask(q, settings[q.locale], model)))
    for (const r of batch) console.log(`${MARK[r.verdict]} ${r.q}`)
    rows.push(...batch)
  }

  const costUsd = rows.reduce((sum, r) => sum + estimateCostUsd(r.usage, model), 0)
  const file = path.resolve(process.cwd(), 'reports/assistant-coverage.md')
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, report(rows, model, costUsd))
  const n = (v: Verdict) => rows.filter((r) => r.verdict === v).length
  console.log(
    `\n✅ ${n('answered')} answered · 🟡 ${n('partial')} partly · ❌ ${n('gap')} gaps · about $${costUsd.toFixed(4)}\nReport: ${file}`,
  )
}

// Top-level await: `payload run` exits as soon as the module finishes evaluating.
try {
  await main()
} catch (e) {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
}
