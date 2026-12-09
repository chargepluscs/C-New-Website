import type { FormDefinition } from './types'

/** Every public form, by id. Forms register here as they are built (contact, service request…). */
export const forms: Record<string, FormDefinition> = {}

export const getForm = (id: string): FormDefinition | null =>
  Object.prototype.hasOwnProperty.call(forms, id) ? forms[id]! : null
