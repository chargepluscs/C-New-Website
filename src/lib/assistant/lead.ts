import type { Payload } from 'payload'

import { completeSubmission } from '@/lib/forms/submit'
import { settingsRecipients } from '@/lib/forms/recipients'
import type { FormDefinition, SubmissionMeta } from '@/lib/forms/types'
import { absoluteUrl } from '@/lib/site'

import { leadInput, type LeadInput } from './tools'

/**
 * A call-back request taken by the assistant. It goes the same way as a form: saved in Leads
 * (source "assistant"), emailed to the contact form's recipients, then sent to CP Manager.
 * Not a public form, so it isn't in the forms registry: only the assistant route creates these.
 */
type AssistantLead = LeadInput & { chatId: number }

export const assistantLeadForm: FormDefinition<typeof leadInput> = {
  id: 'assistant',
  schema: leadInput,
  emailOf: (d) => d.email ?? '',
  toLead: (d) => {
    const chatId = (d as AssistantLead).chatId
    return {
      source: 'assistant',
      name: d.name,
      company: d.company || null,
      email: d.email || null,
      phone: d.phone,
      topic: 'sales',
      message: `${d.need}\n\nChat: ${absoluteUrl(`/admin/collections/assistant-chats/${chatId}`)}`,
    }
  },
  recipients: (payload) => settingsRecipients(payload, 'contact'),
  notification: (d, meta, leadId) => {
    const chatId = (d as AssistantLead).chatId
    return {
      subject: `AI assistant: call back ${d.name}${d.company ? ` (${d.company})` : ''}`,
      title: 'The website assistant took a call-back request',
      rows: [
        ['Name', d.name],
        ['Company', d.company],
        ['Phone', d.phone],
        ['Email', d.email],
        ['Language', meta.locale === 'ar' ? 'Arabic' : 'English'],
        ['Country (from IP)', meta.ipCountry],
        ['Page', meta.pageUrl],
        ['Conversation', absoluteUrl(`/admin/collections/assistant-chats/${chatId}`)],
        ['Lead in the admin', absoluteUrl(`/admin/collections/leads/${leadId}`)],
      ],
      message: { label: 'What they need', text: d.need },
    }
  },
}

export async function saveAssistantLead(
  payload: Payload,
  lead: LeadInput,
  meta: SubmissionMeta,
  chatId: number,
): Promise<{ leadId: number }> {
  const data: AssistantLead = { ...lead, chatId }
  const { leadId } = await completeSubmission(payload, assistantLeadForm as FormDefinition, data, meta)
  return { leadId }
}
