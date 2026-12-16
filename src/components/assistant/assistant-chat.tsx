'use client'

import { ArrowUp, ClipboardList, Headset, MessageCircle, Sparkles, X } from 'lucide-react'
import NextLink from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useId, useRef, useState } from 'react'

import { WhatsAppIcon } from '@/components/icons/social'
import { Turnstile } from '@/components/forms/turnstile'
import { track } from '@/lib/analytics'
import { whatsappHref } from '@/lib/site'

import { ReplyText } from './reply-text'

/**
 * The AI assistant: a chat button at the bottom-start corner (opposite WhatsApp) and its panel.
 * Each message goes to /api/assistant, which streams the reply back as JSON lines. The chat key
 * and the visible messages live in sessionStorage, so the chat survives page changes and reloads
 * in the same tab.
 */

export type AssistantLabels = {
  open: string
  close: string
  title: string
  subtitle: string
  greeting: string
  suggestions: string[]
  placeholder: string
  send: string
  searching: string
  thinking: string
  whatsapp: string
  whatsappMessage: string
  assessment: string
  client: string
  privacy: string
  errors: Record<'off' | 'invalid' | 'rate-limited' | 'turnstile' | 'limit' | 'server' | 'network', string>
}

type Msg = { role: 'user' | 'assistant'; text: string; error?: boolean }

const STORE = 'cp-assistant'
const chip =
  'inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-200'

function load(): { key: string | null; messages: Msg[] } {
  try {
    const raw = sessionStorage.getItem(STORE)
    if (raw) {
      const data = JSON.parse(raw) as { key?: unknown; messages?: unknown }
      return {
        key: typeof data.key === 'string' ? data.key : null,
        messages: Array.isArray(data.messages) ? (data.messages as Msg[]).slice(-40) : [],
      }
    }
  } catch {
    // Storage blocked or corrupt: start fresh.
  }
  return { key: null, messages: [] }
}

export function AssistantChat({
  locale,
  labels,
  whatsappNumber,
  clientPortalUrl,
}: {
  locale: string
  labels: AssistantLabels
  whatsappNumber: string
  clientPortalUrl: string
}) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Msg[]>([])
  const [key, setKey] = useState<string | null>(null)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<'thinking' | 'searching' | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const pathname = usePathname() ?? `/${locale}`
  const panelId = useId()
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const restored = useRef(false)

  useEffect(() => {
    if (!restored.current) return
    try {
      sessionStorage.setItem(STORE, JSON.stringify({ key, messages: messages.slice(-40) }))
    } catch {
      // Ignore: the chat still works, it just won't survive a reload.
    }
  }, [key, messages])

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [messages, status])

  useEffect(() => {
    if (!open) return
    inputRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  useEffect(() => () => abortRef.current?.abort(), [])

  const lastQuestion = [...messages].reverse().find((m) => m.role === 'user')?.text
  const waLink = whatsappHref(
    lastQuestion ? `${labels.whatsappMessage}\n\n"${lastQuestion.slice(0, 300)}"` : labels.whatsappMessage,
    whatsappNumber,
  )
  const allowedOrigins = [clientPortalUrl, typeof window !== 'undefined' ? window.location.origin : '']
    .map((u) => {
      try {
        return new URL(u).origin
      } catch {
        return ''
      }
    })
    .filter(Boolean)

  const send = useCallback(
    async (raw: string) => {
      const message = raw.trim().slice(0, 1000)
      if (!message || busy) return
      setInput('')
      setBusy(true)
      setStatus('thinking')
      setMessages((m) => [...m, { role: 'user', text: message }, { role: 'assistant', text: '' }])
      track('assistant_message', { locale, first: !key })

      const appendText = (text: string) =>
        setMessages((m) => {
          const copy = m.slice()
          const last = copy[copy.length - 1]!
          copy[copy.length - 1] = { ...last, text: last.text + text }
          return copy
        })
      const showError = (text: string) =>
        setMessages((m) => {
          const copy = m.slice()
          const last = copy[copy.length - 1]!
          copy[copy.length - 1] = { role: 'assistant', text: last.text ? `${last.text}\n\n${text}` : text, error: true }
          return copy
        })

      const controller = new AbortController()
      abortRef.current = controller
      try {
        const res = await fetch('/api/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            key,
            message,
            locale,
            page: { path: pathname, title: document.title },
            turnstileToken: key ? undefined : token,
          }),
          signal: controller.signal,
        })
        if (!res.ok || !res.body) {
          const data = (await res.json().catch(() => ({}))) as { error?: keyof AssistantLabels['errors'] }
          if (data.error === 'turnstile') setToken(null)
          showError(labels.errors[data.error ?? 'server'] ?? labels.errors.server)
          return
        }
        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          let nl: number
          while ((nl = buffer.indexOf('\n')) >= 0) {
            const line = buffer.slice(0, nl).trim()
            buffer = buffer.slice(nl + 1)
            if (!line) continue
            const event = JSON.parse(line) as { type: string; text?: string; key?: string; name?: string }
            if (event.type === 'chat' && event.key) setKey(event.key)
            else if (event.type === 'tool') setStatus('searching')
            else if (event.type === 'text' && event.text) {
              setStatus(null)
              appendText(event.text)
            } else if (event.type === 'lead') track('assistant_lead', { locale })
            else if (event.type === 'error') showError(labels.errors.server)
          }
        }
      } catch {
        if (!controller.signal.aborted) showError(labels.errors.network)
      } finally {
        setBusy(false)
        setStatus(null)
        abortRef.current = null
      }
    },
    [busy, key, labels, locale, pathname, token],
  )

  const toggle = () => {
    if (!open) {
      // First open in this tab (or after a reload): bring back the chat from sessionStorage.
      if (!restored.current) {
        const saved = load()
        setKey(saved.key)
        setMessages(saved.messages)
        restored.current = true
      }
      track('assistant_open', { locale })
    }
    setOpen(!open)
  }

  const handoff = (target: string) => track('assistant_handoff', { locale, target })

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? labels.close : labels.open}
        className="fixed start-4 bottom-4 z-40 grid size-14 place-items-center rounded-full bg-forest-900 text-green-400 shadow-[0_10px_30px_-8px_rgb(0_224_112/0.55)] ring-1 ring-green-400/40 transition hover:scale-105 focus-visible:outline-white sm:start-6 sm:bottom-6"
      >
        {open ? <X className="size-6" aria-hidden /> : <Sparkles className="size-6" aria-hidden />}
      </button>

      <section
        id={panelId}
        role="dialog"
        aria-label={labels.title}
        hidden={!open}
        className="fixed start-4 bottom-22 z-50 flex h-[min(600px,calc(100dvh-7rem))] w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl bg-white text-slate-800 shadow-2xl ring-1 ring-black/10 sm:start-6 sm:bottom-24"
      >
        <header className="flex items-center gap-3 bg-forest-900 px-4 py-3 text-white">
          <span className="grid size-9 place-items-center rounded-full bg-green-400/15 text-green-400">
            <Sparkles className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold">{labels.title}</h2>
            <p className="truncate text-xs text-white/70">{labels.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={labels.close}
            className="grid size-8 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white"
          >
            <X className="size-5" aria-hidden />
          </button>
        </header>

        <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm leading-relaxed" aria-live="polite">
          <div className="max-w-[88%] rounded-2xl rounded-ss-sm bg-mint-50 px-3.5 py-2.5">{labels.greeting}</div>
          {messages.length === 0 && (
            <div className="flex flex-wrap gap-2">
              {labels.suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  disabled={busy}
                  className="rounded-full border border-green-600/30 px-3 py-1.5 text-start text-xs font-medium text-green-700 hover:bg-mint-50"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
          {messages.map((m, i) =>
            m.role === 'user' ? (
              <div key={i} className="ms-auto max-w-[85%] rounded-2xl rounded-se-sm bg-forest-900 px-3.5 py-2.5 whitespace-pre-wrap text-white">
                {m.text}
              </div>
            ) : m.text ? (
              <div
                key={i}
                className={`max-w-[88%] rounded-2xl rounded-ss-sm px-3.5 py-2.5 ${m.error ? 'bg-amber-50 text-amber-900' : 'bg-mint-50'}`}
              >
                <ReplyText text={m.text} allowedOrigins={allowedOrigins} />
              </div>
            ) : null,
          )}
          {status && (
            <div className="flex items-center gap-2 text-xs text-slate-500" role="status">
              <span className="flex gap-1" aria-hidden>
                <span className="size-1.5 animate-bounce rounded-full bg-green-500" />
                <span className="size-1.5 animate-bounce rounded-full bg-green-500 [animation-delay:150ms]" />
                <span className="size-1.5 animate-bounce rounded-full bg-green-500 [animation-delay:300ms]" />
              </span>
              {status === 'searching' ? labels.searching : labels.thinking}
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 px-3 pt-2.5 pb-3">
          <div className="mb-2.5 flex flex-wrap gap-1.5 text-xs">
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handoff('whatsapp')}
              className="inline-flex items-center gap-1.5 rounded-full bg-whatsapp/15 px-2.5 py-1 font-medium text-forest-900 hover:bg-whatsapp/25"
            >
              <WhatsAppIcon className="size-3.5" />
              {labels.whatsapp}
            </a>
            <NextLink
              href={`/${locale}/free-it-assessment`}
              onClick={() => handoff('assessment')}
              className={chip}
            >
              <ClipboardList className="size-3.5" aria-hidden />
              {labels.assessment}
            </NextLink>
            {/^https?:\/\//.test(clientPortalUrl) ? (
              <a
                href={clientPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handoff('client-portal')}
                className={chip}
              >
                <Headset className="size-3.5" aria-hidden />
                {labels.client}
              </a>
            ) : (
              <NextLink href={clientPortalUrl} onClick={() => handoff('client-portal')} className={chip}>
                <Headset className="size-3.5" aria-hidden />
                {labels.client}
              </NextLink>
            )}
          </div>

          {!key && open && <Turnstile locale={locale} action="assistant" onToken={setToken} />}

          <form
            onSubmit={(e) => {
              e.preventDefault()
              void send(input)
            }}
            className="flex items-end gap-2 rounded-xl border border-slate-200 px-2.5 py-1.5 focus-within:border-green-600"
          >
            <MessageCircle className="mb-2 size-4 shrink-0 text-slate-400" aria-hidden />
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  void send(input)
                }
              }}
              rows={1}
              maxLength={1000}
              placeholder={labels.placeholder}
              aria-label={labels.placeholder}
              className="max-h-28 min-h-9 flex-1 resize-none bg-transparent py-2 text-sm outline-none placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label={labels.send}
              className="mb-1 grid size-8 shrink-0 place-items-center rounded-full bg-green-500 text-white transition hover:bg-green-600 disabled:opacity-40"
            >
              <ArrowUp className="size-4" aria-hidden />
            </button>
          </form>
          <p className="mt-2 text-[11px] leading-snug text-slate-500">{labels.privacy}</p>
        </div>
      </section>
    </>
  )
}
