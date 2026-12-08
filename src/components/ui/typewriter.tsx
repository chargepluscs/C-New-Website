'use client'

import { useEffect, useState } from 'react'

import { usePrefersReducedMotion } from '@/hooks/use-prefers-reduced-motion'

/**
 * Types and deletes a list of words in a loop. The first word is server-rendered in full,
 * so the headline never renders empty. Purely visual: pair it with an sr-only full text.
 * Under prefers-reduced-motion it shows the first word only.
 */
export function Typewriter({
  words,
  typeMs = 85,
  deleteMs = 45,
  holdMs = 1800,
  className,
}: {
  words: string[]
  typeMs?: number
  deleteMs?: number
  holdMs?: number
  className?: string
}) {
  const reduce = usePrefersReducedMotion()
  const [index, setIndex] = useState(0)
  const [text, setText] = useState(words[0] ?? '')
  const [phase, setPhase] = useState<'type' | 'delete'>('type')

  useEffect(() => {
    if (reduce || words.length < 2) return
    const word = words[index] ?? ''
    let t: ReturnType<typeof setTimeout>
    if (phase === 'type') {
      t =
        text === word
          ? setTimeout(() => setPhase('delete'), holdMs)
          : setTimeout(() => setText(word.slice(0, text.length + 1)), typeMs)
    } else {
      t =
        text.length === 0
          ? setTimeout(() => {
              setIndex((i) => (i + 1) % words.length)
              setPhase('type')
            }, 250)
          : setTimeout(() => setText(text.slice(0, -1)), deleteMs)
    }
    return () => clearTimeout(t)
  }, [phase, text, index, words, reduce, typeMs, deleteMs, holdMs])

  return (
    <span aria-hidden="true" className={className}>
      {reduce ? words[0] : text}
      <span className="animate-caret ms-1 inline-block h-[0.85em] w-[0.08em] translate-y-[0.08em] rounded-full bg-current align-baseline" />
    </span>
  )
}
