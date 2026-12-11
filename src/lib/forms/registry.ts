import { assessmentForm } from './definitions/assessment'
import { contactForm } from './definitions/contact'
import { serviceRequestForm } from './definitions/service-request'
import type { FormDefinition } from './types'

/** Every public form, by id. */
export const forms: Record<string, FormDefinition> = {
  [assessmentForm.id]: assessmentForm as FormDefinition,
  [contactForm.id]: contactForm as FormDefinition,
  [serviceRequestForm.id]: serviceRequestForm as FormDefinition,
}

export const getForm = (id: string): FormDefinition | null =>
  Object.prototype.hasOwnProperty.call(forms, id) ? forms[id]! : null
