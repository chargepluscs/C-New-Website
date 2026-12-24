'use client'

import { ArrowUp, ClipboardList, Headset, RotateCcw, Sparkles, X } from 'lucide-react'
import NextLink from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'

import { WhatsAppIcon } from '@/components/icons/social'
import { Turnstile } from '@/components/forms/turnstile'
import { track } from '@/lib/analytics'
import { whatsappHref } from '@/lib/site'

import { ASK_EVENT, type AskDetail } from './ask-event'
import { ReplyText } from './reply-text'

/**
 * The AI assistant: a labelled "Ask Charge+" button stacked above the WhatsApp button at the
 * bottom-end corner, and its panel (a floating card on desktop, a full-screen sheet on phones).
 * Each message goes to /api/assistant, which streams the reply back as JSON lines. The chat key
 * and the visible messages live in sessionStorage, so the chat survives page changes and reloads
 * in the same tab. Buttons elsewhere on the site open it with a question via ASK_EVENT.
 */

export type SuggestionSet = 'default' | 'plans' | 'products' | 'product' | 'services' | 'dprs'

export type AssistantLabels = {
  open: string
  launcher: string
  close: string
  newChat: string
  title: string
  subtitle: string
  greeting: string
  suggestions: Record<SuggestionSet, string[]>
  placeholder: string
  send: string
  searching: string
  thinking: string
  tools: Record<'plans' | 'company' | 'lead', string>
  whatsapp: string
  whatsappMessage: string
  handoffTitle: string
  assessment: string
  client: string
  privacy: string
  errors: Record<'off' | 'invalid' | 'rate-limited' | 'turnstile' | 'limit' | 'server' | 'network', string>
}

type Msg = { role: 'user' | 'assistant'; text: string; error?: boolean }
type Status = 'thinking' | 'searching' | 'plans' | 'company' | 'lead'

const STORE = 'cp-assistant'
const NEEDS_TURNSTILE = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)
const chip =
  'inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-200'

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

/** Which starter questions fit the page the visitor is on. */
function suggestionSet(pathname: string, locale: string): SuggestionSet {
  const path = pathname.replace(new RegExp(`^/${locale}(?=/|$)`), '') || '/'
  if (path.startsWith('/plans')) return 'plans'
  if (path.startsWith('/dprs')) return 'dprs'
  if (/^\/products\/(?!category\/)[^/]+/.test(path)) return 'product'
  if (path.startsWith('/products')) return 'products'
  if (path.startsWith('/services')) return 'services'
  return 'default'
}

function toolStatus(name: string | undefined): Status {
  if (name === 'get_plans') return 'plans'
  if (name === 'get_company') return 'company'
  if (name === 'save_lead') return 'lead'
  return 'searching'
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
  const [status, setStatus] = useState<Status | null>(null)
  const [token, setToken] = useState<string | null>(null)
  // A question asked before the bot check finished: sent as soon as the token arrives.
  const [queued, setQueued] = useState<string | null>(null)
  const queuedRef = useRef<string | null>(null)
  const pathname = usePathname() ?? `/${locale}`
  const panelId = useId()
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const launcherRef = useRef<HTMLButtonElement>(null)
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
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, status])

  // The text box grows with what is typed, up to its max height.
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [input])

  useEffect(() => {
    if (!open) return
    // Phones get a full-screen sheet: stop the page behind it from scrolling.
    const phone = window.matchMedia('(max-width: 639px)').matches
    const prev = document.body.style.overflow
    if (phone) document.body.style.overflow = 'hidden'
    else inputRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      launcherRef.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open])

  useEffect(() => () => abortRef.current?.abort(), [])

  const restore = () => {
    // First open in this tab (or after a reload): bring back the chat from sessionStorage.
    if (restored.current) return
    const saved = load()
    setKey(saved.key)
    setMessages(saved.messages)
    restored.current = true
  }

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
    async (raw: string, freshToken?: string) => {
      const message = raw.trim().slice(0, 1000)
      if (!message || busy) return
      const botToken = freshToken ?? token
      if (!key && NEEDS_TURNSTILE && !botToken) {
        setInput('')
        queuedRef.current = message
        setQueued(message)
        return
      }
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
            turnstileToken: key ? undefined : botToken,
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
            else if (event.type === 'tool') setStatus(toolStatus(event.name))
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

  // The latest send(), for callbacks registered once (window events, the bot check).
  const sendRef = useRef(send)
  useLayoutEffect(() => {
    sendRef.current = send
  })

  // A question asked before the bot check finished is sent as soon as its token arrives.
  // Kept stable: a new callback would make the Turnstile widget start over.
  const onToken = useCallback((t: string | null) => {
    setToken(t)
    const waiting = queuedRef.current
    if (t && waiting) {
      queuedRef.current = null
      setQueued(null)
      void sendRef.current(waiting, t)
    }
  }, [])

  // "Ask the assistant" buttons elsewhere on the page open the chat with a question.
  useEffect(() => {
    const onAsk = (e: Event) => {
      const { question, source } = (e as CustomEvent<AskDetail>).detail ?? {}
      restore()
      setOpen(true)
      track('assistant_open', { locale, source: source ?? 'inline' })
      // After the restored chat has rendered, so the question joins it.
      if (question) setTimeout(() => void sendRef.current(question), 0)
    }
    window.addEventListener(ASK_EVENT, onAsk)
    return () => window.removeEventListener(ASK_EVENT, onAsk)
  }, [locale])

  const toggle = () => {
    if (!open) {
      restore()
      track('assistant_open', { locale, source: 'launcher' })
    }
    setOpen(!open)
  }

  const close = () => {
    setOpen(false)
    launcherRef.current?.focus()
  }

  const newChat = () => {
    abortRef.current?.abort()
    setMessages([])
    setKey(null)
    queuedRef.current = null
    setQueued(null)
    setInput('')
    track('assistant_new_chat', { locale })
    inputRef.current?.focus()
  }

  const handoff = (target: string) => track('assistant_handoff', { locale, target })
  const suggestions = labels.suggestions[suggestionSet(pathname, locale)] ?? labels.suggestions.default
  const replies = messages.filter((m) => m.role === 'assistant' && m.text && !m.error).length
  const statusText =
    status === 'thinking' || status === null
      ? labels.thinking
      : status === 'searching'
        ? labels.searching
        : labels.tools[status]

  const handoffs = (
    <div className="flex flex-wrap gap-1.5 text-xs">
      <a
        href={waLink}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => handoff('whatsapp')}
        className="inline-flex items-center gap-1.5 rounded-full bg-whatsapp/15 px-3 py-1.5 font-medium text-forest-900 transition hover:bg-whatsapp/25"
      >
        <WhatsAppIcon className="size-3.5" />
        {labels.whatsapp}
      </a>
      <NextLink href={`/${locale}/free-it-assessment`} onClick={() => handoff('assessment')} className={chip}>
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
  )

  return (
    <>
      {/* Launcher: stacked above the WhatsApp button (whatsapp-fab.tsx), same corner. */}
      <button
        ref={launcherRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={labels.open}
        className={`group fixed end-4 bottom-[calc(5.25rem+max(var(--cp-fab-lift,0px),var(--cp-consent-lift,0px)))] z-40 flex h-14 items-center gap-2.5 rounded-full bg-forest-900 ps-4 pe-5 text-white shadow-[0_12px_32px_-8px_rgb(0_224_112/0.6)] ring-1 ring-green-400/50 transition-all duration-300 hover:-translate-y-0.5 hover:bg-forest-800 focus-visible:outline-white sm:end-6 sm:bottom-[calc(5.75rem+max(var(--cp-fab-lift,0px),var(--cp-consent-lift,0px)))] ${open ? 'pointer-events-none translate-y-2 opacity-0' : ''}`}
      >
        <span className="grid size-8 place-items-center rounded-full bg-green-400 text-forest-950">
          <Sparkles className="size-[1.15rem] transition-transform group-hover:rotate-12" aria-hidden />
        </span>
        <span className="text-[0.95rem] font-semibold whitespace-nowrap">{labels.launcher}</span>
      </button>

      <section
        id={panelId}
        role="dialog"
        aria-label={labels.title}
        aria-hidden={!open}
        inert={!open}
        className={`fixed inset-0 z-50 flex flex-col overflow-hidden bg-white text-slate-800 shadow-2xl ring-1 ring-black/10 transition duration-200 ease-out sm:inset-auto sm:end-6 sm:bottom-6 sm:h-[min(680px,calc(100dvh-3rem))] sm:w-[420px] sm:rounded-2xl ${
          open
            ? 'visible translate-y-0 opacity-100 sm:scale-100'
            : 'invisible translate-y-6 opacity-0 sm:translate-y-3 sm:scale-[0.97]'
        } origin-bottom-right rtl:origin-bottom-left`}
      >
        <header className="flex items-center gap-3 bg-forest-900 px-4 py-3.5 text-white pt-[max(0.875rem,env(safe-area-inset-top))]">
          <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-green-400/15 text-green-400 ring-1 ring-green-400/30">
            <Sparkles className="size-5" aria-hidden />
            <span aria-hidden className="absolute -end-0.5 -bottom-0.5 size-3 rounded-full bg-green-400 ring-2 ring-forest-900" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[0.95rem] font-semibold">{labels.title}</h2>
            <p className="truncate text-xs text-white/70">{labels.subtitle}</p>
          </div>
          <a
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => handoff('whatsapp-header')}
            aria-label={labels.whatsapp}
            title={labels.whatsapp}
            className="grid size-9 place-items-center rounded-full text-white/85 transition hover:bg-white/10 hover:text-whatsapp"
          >
            <WhatsAppIcon className="size-[1.15rem]" />
          </a>
          {messages.length ? (
            <button
              type="button"
              onClick={newChat}
              aria-label={labels.newChat}
              title={labels.newChat}
              className="grid size-9 place-items-center rounded-full text-white/85 transition hover:bg-white/10 hover:text-white"
            >
              <RotateCcw className="size-[1.1rem]" aria-hidden />
            </button>
          ) : null}
          <button
            type="button"
            onClick={close}
            aria-label={labels.close}
            title={labels.close}
            className="grid size-9 place-items-center rounded-full text-white/85 transition hover:bg-white/10 hover:text-white"
          >
            <X className="size-5" aria-hidden />
          </button>
        </header>

        <div
          ref={listRef}
          className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-slate-50/60 px-4 py-4 text-sm leading-relaxed"
          aria-live="polite"
        >
          <div className="max-w-[88%] rounded-2xl rounded-ss-sm bg-mint-50 px-3.5 py-2.5 ring-1 ring-green-600/10">
            {labels.greeting}
          </div>
          <p className="px-1 text-[11px] leading-snug text-slate-500">{labels.privacy}</p>

          {messages.length === 0 && (
            <>
              <div className="flex flex-col items-start gap-2 pt-1">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    disabled={busy}
                    className="rounded-2xl border border-green-600/30 bg-white px-3.5 py-2 text-start text-[0.8rem] font-medium text-green-700 transition hover:border-green-600 hover:bg-mint-50"
                  >
                    {s}
                  </button>
                ))}
              </div>
              <div className="pt-3">
                <p className="mb-2 px-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase rtl:tracking-normal">
                  {labels.handoffTitle}
                </p>
                {handoffs}
              </div>
            </>
          )}

          {messages.map((m, i) =>
            m.role === 'user' ? (
              <div
                key={i}
                className="ms-auto max-w-[85%] rounded-2xl rounded-se-sm bg-forest-900 px-3.5 py-2.5 whitespace-pre-wrap text-white"
              >
                {m.text}
              </div>
            ) : m.text ? (
              <div
                key={i}
                className={`max-w-[88%] rounded-2xl rounded-ss-sm px-3.5 py-2.5 ring-1 ${m.error ? 'bg-amber-50 text-amber-900 ring-amber-200' : 'bg-white ring-slate-200/80'}`}
              >
                <ReplyText text={m.text} allowedOrigins={allowedOrigins} />
              </div>
            ) : null,
          )}

          {(status || queued) && (
            <div className="flex items-center gap-2 px-1 text-xs text-slate-500" role="status">
              <span className="flex gap-1" aria-hidden>
                <span className="size-1.5 animate-bounce rounded-full bg-green-500" />
                <span className="size-1.5 animate-bounce rounded-full bg-green-500 [animation-delay:150ms]" />
                <span className="size-1.5 animate-bounce rounded-full bg-green-500 [animation-delay:300ms]" />
              </span>
              {statusText}
            </div>
          )}

          {/* After a couple of answers, offer the people behind the bot again. */}
          {replies >= 2 && !busy && (
            <div className="pt-1">
              <p className="mb-2 px-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase rtl:tracking-normal">
                {labels.handoffTitle}
              </p>
              {handoffs}
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 bg-white px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {!key && open && <Turnstile locale={locale} action="assistant" onToken={onToken} />}

          <form
            onSubmit={(e) => {
              e.preventDefault()
              void send(input)
            }}
            className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-white py-1.5 ps-3.5 pe-1.5 transition focus-within:border-green-600 focus-within:ring-2 focus-within:ring-green-600/15"
          >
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
              className="max-h-32 min-h-9 flex-1 resize-none bg-transparent py-2 text-base outline-none placeholder:text-slate-400 sm:text-sm"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label={labels.send}
              className="mb-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-green-500 text-white transition hover:bg-green-600 disabled:opacity-40"
            >
              <ArrowUp className="size-4.5" aria-hidden />
            </button>
          </form>
        </div>
      </section>
    </>
  )
}
