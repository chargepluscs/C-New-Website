'use client'

import { CheckCircle2 } from 'lucide-react'
import { useState } from 'react'

import { WhatsAppButton } from '@/components/blocks/whatsapp-button'
import { GOVERNORATES } from '@/lib/forms/egypt'
import {
  ASSESSMENT_PREFILL_KEY,
  ASSESSMENT_PROGRESS_KEY,
  ASSESSMENT_STEPS,
  type AssessmentInput,
  assessmentSchema,
  BEST_TIMES,
  COMPANY_SIZES,
  CONTACT_METHODS,
  DEVICE_COUNTS,
  INDUSTRIES,
  IT_SUPPORT,
  PAIN_POINTS,
  SERVERS,
  SITE_COUNTS,
  VISIT_TYPES,
} from '@/lib/forms/schemas/assessment'
import { whatsappHref } from '@/lib/site'

import { CheckboxGroupField, ChoiceField, PhoneField, SelectField, TextareaField, TextField } from './fields'
import { FormKit, type KitLabels } from './form-kit'

type Options = Record<string, string>

export type AssessmentLabels = {
  send: string
  choose: string
  prefilled: string
  steps: { progress: string; titles: string[]; next: string; back: string }
  fields: Record<
    | 'company'
    | 'industry'
    | 'companySize'
    | 'sites'
    | 'governorate'
    | 'itSupport'
    | 'devices'
    | 'servers'
    | 'painPoints'
    | 'painPointsHint'
    | 'notes'
    | 'name'
    | 'jobTitle'
    | 'email'
    | 'phone'
    | 'preferredContact'
    | 'bestTime'
    | 'visitType',
    string
  >
  options: Record<
    'industry' | 'sites' | 'itSupport' | 'servers' | 'painPoints' | 'preferredContact' | 'bestTime' | 'visitType',
    Options
  >
  governorates: Options
  phone: { hint: string }
  thanksTitle: string
  /** "{lead}" is replaced with the request number. */
  thanksText: string
  thanksWhatsapp: string
  /** "{company}" and "{lead}" are filled in. */
  whatsappMessage: string
}

const defaults = {
  company: '',
  industry: '',
  companySize: '',
  sites: '',
  governorate: '',
  itSupport: '',
  devices: '',
  servers: '',
  painPoints: [],
  notes: '',
  name: '',
  jobTitle: '',
  email: '',
  phone: '',
  preferredContact: 'whatsapp',
  bestTime: '',
  visitType: 'either',
} as unknown as AssessmentInput

const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''))

const list = (values: readonly string[], labels: Options) => values.map((v) => ({ value: v, label: labels[v] ?? v }))

/** What the quiz left for us: company, size and contact details, plus its lead ID. Read once. */
function readPrefill(): Partial<AssessmentInput> | null {
  try {
    const raw = sessionStorage.getItem(ASSESSMENT_PREFILL_KEY)
    if (!raw) return null
    sessionStorage.removeItem(ASSESSMENT_PREFILL_KEY)
    const p = JSON.parse(raw) as Record<string, unknown>
    const out: Record<string, unknown> = {}
    for (const k of ['company', 'companySize', 'name', 'email', 'phone', 'quizLeadId'] as const) {
      if (typeof p[k] === 'string' || typeof p[k] === 'number') out[k] = p[k]
    }
    return Object.keys(out).length ? (out as Partial<AssessmentInput>) : null
  } catch {
    return null
  }
}

/** /free-it-assessment (§12.2 Stage 10): three steps, one email code, one lead. */
export function AssessmentForm({
  locale,
  kit,
  labels,
  whatsappNumber,
}: {
  locale: string
  kit: KitLabels
  labels: AssessmentLabels
  whatsappNumber: string
}) {
  const [prefilled, setPrefilled] = useState(false)

  const o = labels.options
  const governorates = [
    { value: '', label: labels.governorates.choose ?? labels.choose },
    ...GOVERNORATES.map((g) => ({ value: g, label: labels.governorates[g] ?? g })),
  ]

  return (
    <FormKit
      formId="assessment"
      schema={assessmentSchema}
      defaultValues={defaults}
      locale={locale}
      labels={kit}
      whatsappHref={whatsappHref(undefined, whatsappNumber)}
      submitLabel={labels.send}
      persistKey={ASSESSMENT_PROGRESS_KEY}
      prefill={() => {
        const p = readPrefill()
        if (p) setPrefilled(true)
        return p
      }}
      events={{ start: 'assessment_start', step: 'assessment_step', submit: 'assessment_submit' }}
      steps={{ fields: ASSESSMENT_STEPS as string[][], labels: labels.steps }}
      renderDone={(result, values) => {
        const lead = result.leadId ?? ''
        const company = (result.data?.company as string | undefined) ?? values.company
        return (
          <div className="rounded-3xl border border-green-600/30 bg-green-50 p-8 text-center">
            <CheckCircle2 aria-hidden className="mx-auto size-12 text-green-600" />
            <h3 className="mt-4 text-2xl font-semibold text-forest-950">{labels.thanksTitle}</h3>
            <p className="mx-auto mt-2 max-w-md text-slate-600">{fill(labels.thanksText, { lead })}</p>
            <WhatsAppButton
              href={whatsappHref(fill(labels.whatsappMessage, { company, lead }), whatsappNumber)}
              label={labels.thanksWhatsapp}
              size="md"
              className="mt-6"
            />
          </div>
        )
      }}
    >
      {(form, { step }) => (
        <div className="space-y-6">
          {prefilled && step === 0 ? (
            <p className="rounded-xl bg-mint-50 px-4 py-3 text-sm text-green-800">{labels.prefilled}</p>
          ) : null}
          {step === 0 ? (
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                form={form}
                name="company"
                label={labels.fields.company}
                labels={kit}
                required
                autoComplete="organization"
                className="sm:col-span-2"
              />
              <SelectField
                form={form}
                name="industry"
                label={labels.fields.industry}
                labels={kit}
                options={[{ value: '', label: labels.choose }, ...list(INDUSTRIES, o.industry)]}
              />
              <SelectField
                form={form}
                name="governorate"
                label={labels.fields.governorate}
                labels={kit}
                options={governorates}
              />
              <ChoiceField
                form={form}
                name="companySize"
                label={labels.fields.companySize}
                labels={kit}
                required
                columns={3}
                className="sm:col-span-2"
                options={COMPANY_SIZES.map((v) => ({ value: v, label: v }))}
              />
              <ChoiceField
                form={form}
                name="sites"
                label={labels.fields.sites}
                labels={kit}
                columns={4}
                className="sm:col-span-2"
                options={list(SITE_COUNTS, o.sites)}
              />
            </div>
          ) : null}
          {step === 1 ? (
            <div className="grid gap-5 sm:grid-cols-2">
              <ChoiceField
                form={form}
                name="itSupport"
                label={labels.fields.itSupport}
                labels={kit}
                className="sm:col-span-2"
                options={list(IT_SUPPORT, o.itSupport)}
              />
              <SelectField
                form={form}
                name="devices"
                label={labels.fields.devices}
                labels={kit}
                options={[{ value: '', label: labels.choose }, ...DEVICE_COUNTS.map((v) => ({ value: v, label: v }))]}
              />
              <ChoiceField
                form={form}
                name="servers"
                label={labels.fields.servers}
                labels={kit}
                columns={3}
                options={list(SERVERS, o.servers)}
              />
              <CheckboxGroupField
                form={form}
                name="painPoints"
                label={labels.fields.painPoints}
                hint={labels.fields.painPointsHint}
                labels={kit}
                className="sm:col-span-2"
                options={list(PAIN_POINTS, o.painPoints)}
              />
              <TextareaField
                form={form}
                name="notes"
                label={labels.fields.notes}
                labels={kit}
                rows={3}
                maxLength={1500}
                className="sm:col-span-2"
              />
            </div>
          ) : null}
          {step === 2 ? (
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField form={form} name="name" label={labels.fields.name} labels={kit} required autoComplete="name" />
              <TextField
                form={form}
                name="jobTitle"
                label={labels.fields.jobTitle}
                labels={kit}
                autoComplete="organization-title"
              />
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
              <PhoneField form={form} name="phone" label={labels.fields.phone} labels={kit} required {...labels.phone} />
              <ChoiceField
                form={form}
                name="preferredContact"
                label={labels.fields.preferredContact}
                labels={kit}
                required
                columns={3}
                className="sm:col-span-2"
                options={list(CONTACT_METHODS, o.preferredContact)}
              />
              <ChoiceField
                form={form}
                name="bestTime"
                label={labels.fields.bestTime}
                labels={kit}
                options={list(BEST_TIMES, o.bestTime)}
              />
              <ChoiceField
                form={form}
                name="visitType"
                label={labels.fields.visitType}
                labels={kit}
                required
                columns={3}
                options={list(VISIT_TYPES, o.visitType)}
              />
            </div>
          ) : null}
        </div>
      )}
    </FormKit>
  )
}
