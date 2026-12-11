'use client'

import { ArrowLeft, ArrowRight, CircleAlert, CircleCheck, CircleX, Clock, RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { WhatsAppButton } from '@/components/blocks/whatsapp-button'
import { SelectField, TextField } from '@/components/forms/fields'
import { FormKit, type KitLabels } from '@/components/forms/form-kit'
import { Button, ButtonLink } from '@/components/ui/button'
import { Link } from '@/i18n/navigation'
import { track } from '@/lib/analytics'
import { ASSESSMENT_PREFILL_KEY, COMPANY_SIZES } from '@/lib/forms/schemas/assessment'
import { type QuizInput, quizSchema } from '@/lib/forms/schemas/quiz'
import {
  AREAS,
  type AreaId,
  areaTone,
  BANDS,
  type BandId,
  type QuestionId,
  QUESTIONS,
  type QuizCopy,
} from '@/lib/health-check/quiz'
import { type Answers, scoreQuiz } from '@/lib/health-check/score'
import { routes } from '@/lib/routes'
import { whatsappHref } from '@/lib/site'
import { cn } from '@/lib/utils'

export type QuizLabels = {
  start: string
  facts: string[]
  /** "{n}", "{total}", "{minutes}". */
  progress: string
  why: string
  back: string
  next: string
  seeScore: string
  scoreTitle: string
  outOf: string
  unlockTitle: string
  unlockText: string
  fields: Record<'name' | 'email' | 'company' | 'companySize', string>
  choose: string
  send: string
  areasTitle: string
  tones: Record<'green' | 'amber' | 'red', string>
  prioritiesTitle: string
  noPriorities: string
  fixedBy: string
  book: string
  whatsapp: string
  /** "{score}", "{band}". */
  whatsappMessage: string
  emailed: string
  retake: string
}

type Report = { leadId?: number; total: number; band: BandId; areas: Record<AreaId, number>; priorities: AreaId[] }

const PROGRESS_KEY = 'cp:quiz-progress'
const SECONDS_PER_QUESTION = 15

const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''))

const toneStyle = {
  green: { bar: 'bg-green-600', text: 'text-green-700', Icon: CircleCheck },
  amber: { bar: 'bg-amber-500', text: 'text-amber-700', Icon: CircleAlert },
  red: { bar: 'bg-red-600', text: 'text-red-700', Icon: CircleX },
} as const

/**
 * The IT health check (§12.2 Stage 11): one question per screen with big answer buttons, the
 * score at once (scored here for speed), then the full report behind a verified email (scored
 * again on the server, and that's the one shown).
 */
export function HealthCheckQuiz({
  locale,
  copy,
  labels,
  kit,
  whatsappNumber,
}: {
  locale: string
  copy: QuizCopy
  labels: QuizLabels
  kit: KitLabels
  whatsappNumber: string
}) {
  // -1: intro, 0–11: a question, 12: the result.
  const [index, setIndex] = useState(-1)
  const [answers, setAnswers] = useState<Answers>({})
  const heading = useRef<HTMLHeadingElement>(null)
  const total = QUESTIONS.length
  const done = index >= total

  // Answers survive a refresh in this tab.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(PROGRESS_KEY) ?? 'null') as {
        answers?: Answers
        index?: number
      } | null
      if (saved?.answers && typeof saved.index === 'number') {
        // Read after hydration so the server HTML is the same for everyone.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setAnswers(saved.answers)
        setIndex(Math.min(saved.index, total))
      }
    } catch {
      // ignore
    }
  }, [total])
  useEffect(() => {
    if (index < 0) return
    try {
      sessionStorage.setItem(PROGRESS_KEY, JSON.stringify({ answers, index }))
    } catch {
      // ignore
    }
  }, [answers, index])

  const result = useMemo(() => scoreQuiz(answers), [answers])

  const go = (next: number) => {
    setIndex(next)
    if (next === total) track('quiz_complete', { band: scoreQuiz(answers).band, locale })
    setTimeout(() => heading.current?.focus(), 0)
  }

  const choose = (id: QuestionId, points: number) => {
    setAnswers((a) => ({ ...a, [id]: points }))
    track('quiz_answer', { question: index + 1, locale })
    setTimeout(() => go(index + 1), 180)
  }

  const restart = () => {
    setAnswers({})
    try {
      sessionStorage.removeItem(PROGRESS_KEY)
    } catch {
      // ignore
    }
    go(0)
  }

  if (index < 0) {
    return (
      <div className="text-center" data-quiz-state="intro">
        <ul className="flex flex-wrap justify-center gap-2">
          {labels.facts.map((f) => (
            <li key={f} className="rounded-full bg-mint-50 px-4 py-1.5 text-sm font-medium text-green-800">
              {f}
            </li>
          ))}
        </ul>
        <Button
          type="button"
          variant="solid"
          size="lg"
          className="mt-8"
          onClick={() => {
            track('quiz_start', { locale })
            go(0)
          }}
        >
          {labels.start}
          <ArrowRight aria-hidden className="rtl:-scale-x-100" />
        </Button>
      </div>
    )
  }

  if (!done) {
    const q = QUESTIONS[index]!
    const qc = copy.questions[q.id]
    const area = copy.areas[q.area]
    const chosen = answers[q.id]
    const minutes = Math.max(1, Math.ceil(((total - index) * SECONDS_PER_QUESTION) / 60))
    return (
      <div data-quiz-state="question" data-question={index + 1}>
        <div className="flex items-center justify-between gap-4 text-sm text-slate-600">
          <p className="flex items-center gap-1.5">
            <Clock aria-hidden className="size-4" />
            {fill(labels.progress, { n: index + 1, total, minutes })}
          </p>
          <p className="font-semibold text-green-700">{area.title}</p>
        </div>
        <div
          className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={index}
          aria-label={fill(labels.progress, { n: index + 1, total, minutes })}
        >
          <div
            className="h-full rounded-full bg-green-600 transition-[width] duration-300"
            style={{ width: `${(index / total) * 100}%` }}
          />
        </div>

        <h2 ref={heading} tabIndex={-1} className="mt-8 text-2xl font-bold text-forest-900 outline-none sm:text-3xl">
          {qc.text}
        </h2>
        <p className="mt-3 text-slate-600">
          <span className="font-semibold text-forest-900">{labels.why}: </span>
          {qc.why}
        </p>

        <ul className="mt-8 grid gap-3 sm:grid-cols-2">
          {qc.options.map((label, points) => (
            <li key={points}>
              <button
                type="button"
                aria-pressed={chosen === points}
                onClick={() => choose(q.id, points)}
                className={cn(
                  'flex min-h-16 w-full items-center gap-3 rounded-2xl border bg-white px-5 py-4 text-start text-base font-medium text-forest-950 transition hover:border-green-600 focus-visible:ring-2 focus-visible:ring-green-600/30 focus-visible:outline-none',
                  chosen === points ? 'border-green-600 bg-mint-50 ring-1 ring-green-600' : 'border-slate-300',
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'grid size-6 shrink-0 place-items-center rounded-full border-2',
                    chosen === points ? 'border-green-600 bg-green-600' : 'border-slate-300',
                  )}
                >
                  {chosen === points ? <span className="size-2 rounded-full bg-white" /> : null}
                </span>
                {label}
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex items-center justify-between gap-3">
          <Button type="button" variant="outline-dark" size="md" onClick={() => go(index - 1)} disabled={index === 0}>
            <ArrowLeft aria-hidden className="rtl:-scale-x-100" />
            {labels.back}
          </Button>
          {chosen !== undefined ? (
            <Button type="button" variant="solid" size="md" onClick={() => go(index + 1)}>
              {index === total - 1 ? labels.seeScore : labels.next}
              <ArrowRight aria-hidden className="rtl:-scale-x-100" />
            </Button>
          ) : null}
        </div>
      </div>
    )
  }

  // The result. A missing answer (an old saved session) sends the visitor back to it.
  const firstMissing = QUESTIONS.findIndex((q) => answers[q.id] === undefined)
  if (firstMissing >= 0) {
    return (
      <div className="text-center">
        <Button type="button" variant="solid" size="lg" onClick={() => go(firstMissing)}>
          {labels.next}
        </Button>
      </div>
    )
  }

  const defaults = {
    answers: answers as QuizInput['answers'],
    name: '',
    email: '',
    company: '',
    companySize: '',
  } as unknown as QuizInput

  return (
    <div data-quiz-state="result">
      <h2 ref={heading} tabIndex={-1} className="sr-only outline-none">
        {labels.scoreTitle}
      </h2>
      <ScoreCard total={result.total} band={result.band} labels={labels} copy={copy} />

      <div className="mt-10">
        <FormKit
          formId="quiz"
          schema={quizSchema}
          defaultValues={defaults}
          locale={locale}
          labels={kit}
          whatsappHref={whatsappHref(undefined, whatsappNumber)}
          submitLabel={labels.send}
          events={{ submit: 'quiz_report_unlock' }}
          renderDone={(res, values) => (
            <FullReport
              report={res.data as unknown as Report}
              copy={copy}
              labels={labels}
              whatsappNumber={whatsappNumber}
              contact={values}
              onRestart={restart}
            />
          )}
        >
          {(form) => (
            <div className="rounded-3xl border border-slate-200 bg-mint-50/60 p-6 sm:p-8">
              <h3 className="text-xl font-bold text-forest-900">{labels.unlockTitle}</h3>
              <p className="mt-2 text-slate-600">{labels.unlockText}</p>
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <TextField form={form} name="name" label={labels.fields.name} labels={kit} required autoComplete="name" />
                <TextField
                  form={form}
                  name="email"
                  type="email"
                  dir="ltr"
                  label={labels.fields.email}
                  labels={kit}
                  required
                  autoComplete="email"
                  inputMode="email"
                />
                <TextField
                  form={form}
                  name="company"
                  label={labels.fields.company}
                  labels={kit}
                  autoComplete="organization"
                />
                <SelectField
                  form={form}
                  name="companySize"
                  label={labels.fields.companySize}
                  labels={kit}
                  options={[{ value: '', label: labels.choose }, ...COMPANY_SIZES.map((v) => ({ value: v, label: v }))]}
                />
              </div>
            </div>
          )}
        </FormKit>
      </div>
    </div>
  )
}

function ScoreCard({ total, band, labels, copy }: { total: number; band: BandId; labels: QuizLabels; copy: QuizCopy }) {
  const tone = BANDS.find((b) => b.id === band)?.tone ?? 'amber'
  const { Icon, text } = toneStyle[tone]
  const c = 2 * Math.PI * 52
  const stroke = { green: 'var(--color-green-600)', amber: 'var(--color-amber-500)', red: 'var(--color-red-600)' }[tone]
  return (
    <div className="flex flex-col items-center gap-6 rounded-3xl border border-slate-200 bg-white p-6 text-center sm:flex-row sm:p-8 sm:text-start">
      <svg viewBox="0 0 120 120" className="size-36 shrink-0" role="img" aria-label={`${total} ${labels.outOf}`}>
        <circle cx="60" cy="60" r="52" fill="none" stroke="var(--color-slate-200)" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r="52"
          fill="none"
          stroke={stroke}
          strokeWidth="10"
          strokeLinecap="round"
          transform="rotate(-90 60 60)"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - total / 100)}
        />
        <text x="60" y="66" textAnchor="middle" className="fill-forest-950 text-[30px] font-extrabold" data-quiz-score>
          {total}
        </text>
        <text x="60" y="84" textAnchor="middle" className="fill-slate-500 text-[10px]">
          {labels.outOf}
        </text>
      </svg>
      <div>
        <p className="text-sm text-slate-500">{labels.scoreTitle}</p>
        <p className={cn('mt-1 flex items-center justify-center gap-2 text-2xl font-bold sm:justify-start', text)} data-quiz-band={band}>
          <Icon aria-hidden className="size-6" />
          {copy.bands[band].name}
        </p>
        <p className="mt-2 text-lg text-forest-900">{copy.bands[band].summary}</p>
      </div>
    </div>
  )
}

function FullReport({
  report,
  copy,
  labels,
  whatsappNumber,
  contact,
  onRestart,
}: {
  report: Report
  copy: QuizCopy
  labels: QuizLabels
  whatsappNumber: string
  contact: { name: string; email: string; company: string; companySize: string }
  onRestart: () => void
}) {
  const wa = whatsappHref(
    fill(labels.whatsappMessage, { score: report.total, band: copy.bands[report.band].name }).replace(/[⁦-⁩]/g, ''),
    whatsappNumber,
  )
  const carryOver = () => {
    try {
      sessionStorage.setItem(
        ASSESSMENT_PREFILL_KEY,
        JSON.stringify({ ...contact, quizLeadId: report.leadId }),
      )
    } catch {
      // ignore: the form just starts empty
    }
  }
  return (
    <div className="space-y-10 text-start" data-quiz-state="report">
      <section>
        <h3 className="text-xl font-bold text-forest-900">{labels.areasTitle}</h3>
        <ul className="mt-5 space-y-4">
          {AREAS.map((a) => {
            const score = report.areas[a.id]
            const tone = areaTone(score)
            const { bar, text, Icon } = toneStyle[tone]
            return (
              <li key={a.id} data-area={a.id}>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-semibold text-forest-900">{copy.areas[a.id].title}</span>
                  <span className={cn('flex items-center gap-1.5 font-semibold', text)}>
                    <Icon aria-hidden className="size-4" />
                    {labels.tones[tone]} · <span className="tabular-nums">{score}</span>
                  </span>
                </div>
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200" aria-hidden>
                  <div className={cn('h-full rounded-full', bar)} style={{ width: `${Math.max(score, 3)}%` }} />
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      <section>
        <h3 className="text-xl font-bold text-forest-900">{labels.prioritiesTitle}</h3>
        {report.priorities.length ? (
          <ol className="mt-5 space-y-4">
            {report.priorities.map((id, i) => {
              const area = AREAS.find((a) => a.id === id)!
              return (
                <li key={id} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-5">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-forest-900 text-sm font-bold text-white">
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-semibold text-forest-900">{copy.areas[id].title}</p>
                    <p className="mt-1 text-slate-600">{copy.areas[id].priority}</p>
                    <p className="mt-2 text-sm">
                      <span className="text-slate-500">{labels.fixedBy} </span>
                      <Link href={area.href} className="font-semibold text-green-700 hover:underline">
                        {copy.areas[id].service}
                      </Link>
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        ) : (
          <p className="mt-4 text-slate-600">{labels.noPriorities}</p>
        )}
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <ButtonLink href={routes.assessment} onClick={carryOver} variant="solid" size="lg">
          {labels.book}
          <ArrowRight aria-hidden className="rtl:-scale-x-100" />
        </ButtonLink>
        <WhatsAppButton href={wa} label={labels.whatsapp} size="lg" />
      </div>
      <p className="text-sm text-slate-500">{labels.emailed}</p>
      <button
        type="button"
        onClick={onRestart}
        className="inline-flex items-center gap-2 text-sm font-semibold text-green-700 hover:underline"
      >
        <RotateCcw aria-hidden className="size-4" />
        {labels.retake}
      </button>
    </div>
  )
}
