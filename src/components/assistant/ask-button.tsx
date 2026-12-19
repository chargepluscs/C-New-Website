'use client'

import { Sparkles } from 'lucide-react'

import { cn } from '@/lib/utils'

import { askAssistant } from './ask-event'

/** A button inside a page that opens the assistant with a ready question. */
export function AskButton({
  question,
  label,
  source,
  tone = 'light',
  className,
}: {
  question: string
  label: string
  source: string
  tone?: 'light' | 'dark'
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={() => askAssistant({ question, source })}
      className={cn(
        'group/ask inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition',
        tone === 'dark'
          ? 'bg-white/8 text-green-300 ring-1 ring-white/15 hover:bg-white/12 hover:text-white'
          : 'bg-white text-green-700 ring-1 ring-green-600/25 hover:bg-mint-50 hover:ring-green-600/50',
        className,
      )}
    >
      <Sparkles aria-hidden className="size-4 transition-transform group-hover/ask:rotate-12" />
      {label}
    </button>
  )
}
