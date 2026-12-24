import { action, computed, reatomForm, wrap } from '@reatom/core'

import { withFormSavedState } from './with-form-saved-state'

interface Profile {
  name: string
  city: string
}

const saveProfile = async (profile: Profile): Promise<Profile> => {
  const body = JSON.stringify(profile)
  const response = await fetch('/api/profile', { method: 'PUT', body })
  if (!response.ok) throw new Error(`Not saved: ${response.status}`)
  return await response.json()
}

// --- A save button that is enabled only for unsaved values ---

const profileForm = reatomForm(
  { name: '', city: '' },
  {
    name: 'profileForm',
    onSubmit: async (state: Profile) => await wrap(saveProfile(state)),
  },
).extend(withFormSavedState())

const canSave = computed(
  () => profileForm.focus().dirty && profileForm.submit.ready(),
  'canSave',
)
canSave.subscribe((enabled) => console.log({ enabled }))

profileForm.fields.name.change('Ada')
profileForm.submit().catch((error) => console.log(error))

// --- Take the values that the server returns ---

const save = action(async () => {
  const saved = await wrap(profileForm.submit())
  const unedited = profileForm
    .fieldsList()
    .filter((field) => !field.focus().dirty)
  profileForm.init(saved)
  for (const field of unedited) field.reset()
}, 'save')

save().catch((error) => console.log(error))
