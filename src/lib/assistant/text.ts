/**
 * Plain text for the assistant's tool results: Lexical rich text flattened to paragraphs, and
 * long text cut at a word boundary, so a lookup never sends more than the bot needs.
 */

type LexicalNode = { type?: string; text?: string; children?: LexicalNode[] }

const BLOCK_TYPES = new Set(['paragraph', 'heading', 'listitem', 'quote'])

/** Lexical JSON (Payload richText) → plain text, one line per paragraph, heading or list item. */
export function richTextToPlain(value: unknown): string {
  const root = (value as { root?: LexicalNode } | null)?.root
  if (!root) return ''
  const lines: string[] = []
  let current = ''
  const walk = (node: LexicalNode) => {
    if (typeof node.text === 'string') current += node.text
    if (node.type === 'linebreak') current += '\n'
    node.children?.forEach(walk)
    if (node.type && BLOCK_TYPES.has(node.type)) {
      const line = current.trim()
      if (line) lines.push(node.type === 'listitem' ? `- ${line}` : line)
      current = ''
    }
  }
  walk(root)
  if (current.trim()) lines.push(current.trim())
  return lines.join('\n')
}

/** Cut to at most `max` characters, at a word boundary, with an ellipsis when cut. */
export function clip(text: string | null | undefined, max: number): string {
  const s = String(text ?? '').trim()
  if (s.length <= max) return s
  const cut = s.slice(0, max)
  const space = cut.lastIndexOf(' ')
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`
}

/** Keys of page-block fields that never hold visitor-facing text (links, ids, styling, media). */
const SKIP_KEY =
  /^(id|_.*|blockType|blockName|slug|href|url|links?|icon|variant|style|theme|tone|color|align|anchor|image|media|video|logo|photo|createdAt|updatedAt)$/i

/**
 * The visitor-facing text of a page's blocks (Payload `blocks` field, depth 0), one item per line:
 * headings, body copy, rich text and stats ("120+ companies"). Relationship ids, links, styling
 * values and media are left out, and repeated lines appear once.
 */
export function blocksToPlain(value: unknown): string {
  const out: string[] = []
  const walk = (v: unknown, key: string) => {
    if (v == null || SKIP_KEY.test(key)) return
    if (typeof v === 'string') {
      const t = v.trim()
      // Skip select values and paths ("center", "dark", "/plans"): real copy has a letter and isn't a lone code word.
      if (t && /\p{L}/u.test(t) && !/^[a-z0-9-]+$/.test(t) && !/^(https?:|\/|#)/.test(t)) out.push(t)
      return
    }
    if (Array.isArray(v)) return v.forEach((x) => walk(x, ''))
    if (typeof v !== 'object') return
    const o = v as Record<string, unknown>
    if ('root' in o) {
      const t = richTextToPlain(o)
      if (t) out.push(t)
      return
    }
    // A stat: { value: 120, suffix: "+", label: "companies" } → "120+ companies".
    if (typeof o.value === 'number' && typeof o.label === 'string') {
      out.push(`${o.value}${typeof o.suffix === 'string' ? o.suffix : ''} ${o.label}`.trim())
      return
    }
    for (const [k, x] of Object.entries(o)) walk(x, k)
  }
  walk(value, '')
  return [...new Set(out)].join('\n')
}
