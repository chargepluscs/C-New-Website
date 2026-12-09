import { contactForm } from './definitions/contact'
import type { FormDefinition } from './types'

/** Every public form, by id. */
export const forms: Record<string, FormDefinition> = {
  [contactForm.id]: contactForm as FormDefinition,
}

export const getForm = (id: string): FormDefinition | null =>
  Object.prototype.hasOwnProperty.call(forms, id) ? forms[id]! : null
