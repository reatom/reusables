import { action, reatomForm } from '@reatom/core'

import { withFormUnsavedWarning } from './with-form-unsaved-warning'

// Basic: browser "Leave site?" dialog when form is dirty
export const settingsForm = reatomForm(
  { name: '', email: '' },
  {
    onSubmit: async (state) => {
      console.log('Saved', state)
    },
  },
).extend(withFormUnsavedWarning())

// Call in reatomFactoryComponent or a route loader:
settingsForm.waitUnsavedWarning()

// With custom predicate: only warn for specific fields
export const profileForm = reatomForm(
  { bio: '', avatar: '' },
  {
    onSubmit: async (state) => {
      console.log('Saved', state)
    },
  },
).extend(withFormUnsavedWarning((form) => form.fields.bio.focus().dirty))

// Call in reatomFactoryComponent or a route loader:
profileForm.waitUnsavedWarning()

// Navigation inside the app sends no `beforeunload`: check the form there.
export const leave = action((go: () => void) => {
  if (settingsForm.focus().dirty && !confirm('Discard the changes?')) return
  go()
}, 'leave')
