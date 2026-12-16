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
