import NextLink from 'next/link'
import { Fragment, type ReactNode } from 'react'

/**
 * The assistant's replies, rendered from the small Markdown subset it is told to use: paragraphs,
 * "- " lists, **bold** and [links](url). Built as React elements (no HTML injection). Links work
 * only to this site's own pages, WhatsApp and the client help desk; any other URL shows as text.
 */

export function isAllowedHref(href: string, allowedOrigins: string[]): boolean {
  if (href.startsWith('/') && !href.startsWith('//')) return true
  try {
    const url = new URL(href)
    return url.protocol === 'https:' && (url.hostname === 'wa.me' || allowedOrigins.includes(url.origin))
  } catch {
    return false
  }
}

const INLINE = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g

function inline(text: string, allowed: string[], keyBase: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  let i = 0
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const key = `${keyBase}-${i++}`
    if (m[1] !== undefined) {
      // Bold may wrap a link ("**[Core+](/en/plans)**"): render what's inside too.
      out.push(<strong key={key}>{inline(m[1], allowed, key)}</strong>)
    } else if (isAllowedHref(m[3]!, allowed)) {
      const className = 'font-medium text-green-700 underline underline-offset-2 hover:text-green-600'
      // Own pages navigate in place (the chat stays open); WhatsApp and the help desk open a tab.
      out.push(
        m[3]!.startsWith('/') ? (
          <NextLink key={key} href={m[3]!} className={className}>
            {m[2]}
          </NextLink>
        ) : (
          <a key={key} href={m[3]} className={className} target="_blank" rel="noopener noreferrer">
            {m[2]}
          </a>
        ),
      )
    } else {
      out.push(m[2])
    }
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

const LIST_ITEM = /^\s*([-*•]|\d+\.)\s+/

/** A block's lines, with runs of list items grouped, so "Intro:\n- a\n- b" gets a real list. */
function groupLines(lines: string[]): { list: boolean; lines: string[] }[] {
  const groups: { list: boolean; lines: string[] }[] = []
  for (const line of lines) {
    const list = LIST_ITEM.test(line)
    const last = groups[groups.length - 1]
    if (last && last.list === list) last.lines.push(line)
    else groups.push({ list, lines: [line] })
  }
  return groups
}

export function ReplyText({ text, allowedOrigins }: { text: string; allowedOrigins: string[] }) {
  const blocks = text.trim().split(/\n{2,}/)
  return (
    <>
      {blocks.flatMap((block, b) =>
        groupLines(block.split('\n').filter((l) => l.trim())).map((group, g) => {
          const key = `${b}-${g}`
          if (group.list) {
            return (
              <ul key={key} className="my-1.5 list-disc space-y-1 ps-5">
                {group.lines.map((l, i) => (
                  <li key={i}>{inline(l.replace(LIST_ITEM, ''), allowedOrigins, `${key}-${i}`)}</li>
                ))}
              </ul>
            )
          }
          return (
            <p key={key} className="my-1.5 first:mt-0 last:mb-0">
              {group.lines.map((l, i) => (
                <Fragment key={i}>
                  {i > 0 && <br />}
                  {inline(l, allowedOrigins, `${key}-${i}`)}
                </Fragment>
              ))}
            </p>
          )
        }),
      )}
    </>
  )
}
