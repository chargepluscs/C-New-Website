'use client'

import { GOVERNORATES } from '@/lib/forms/egypt'
import { CONTACT_TOPICS, type ContactInput, contactSchema } from '@/lib/forms/schemas/contact'

import { PhoneField, SelectField, TextareaField, TextField } from './fields'
import { FormKit, type KitLabels } from './form-kit'

export type ContactFormLabels = {
  fields: Record<'name' | 'email' | 'phone' | 'company' | 'governorate' | 'topic' | 'message', string>
  topics: Record<(typeof CONTACT_TOPICS)[number], string>
  governorates: Record<(typeof GOVERNORATES)[number], string> & { choose: string }
  send: string
  phone: { hint: string }
}

const defaults: ContactInput = {
  name: '',
  email: '',
  phone: '',
  company: '',
  governorate: '',
  topic: 'sales',
  message: '',
}

/** The /contact form (§8.1 B). Email, phone and message are required; the email is verified by code. */
export function ContactForm({
  locale,
  kit,
  labels,
  whatsappHref,
}: {
  locale: string
  kit: KitLabels
  labels: ContactFormLabels
  whatsappHref: string
}) {
  return (
    <FormKit
      formId="contact"
      schema={contactSchema}
      defaultValues={defaults}
      locale={locale}
      labels={kit}
      whatsappHref={whatsappHref}
      submitLabel={labels.send}
    >
      {(form) => (
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField form={form} name="name" label={labels.fields.name} labels={kit} autoComplete="name" />
          <TextField
            form={form}
            name="company"
            label={labels.fields.company}
            labels={kit}
            autoComplete="organization"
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
          <PhoneField
            form={form}
            name="phone"
            label={labels.fields.phone}
            labels={kit}
            required
            {...labels.phone}
          />
          <SelectField
            form={form}
            name="governorate"
            label={labels.fields.governorate}
            labels={kit}
            options={[
              { value: '', label: labels.governorates.choose },
              ...GOVERNORATES.map((g) => ({ value: g, label: labels.governorates[g] })),
            ]}
          />
          <SelectField
            form={form}
            name="topic"
            label={labels.fields.topic}
            labels={kit}
            options={CONTACT_TOPICS.map((t) => ({ value: t, label: labels.topics[t] }))}
          />
          <TextareaField
            form={form}
            name="message"
            label={labels.fields.message}
            labels={kit}
            required
            className="sm:col-span-2"
            maxLength={3000}
          />
        </div>
      )}
    </FormKit>
  )
}
