import { computed, reatomField, reatomForm } from '@reatom/core'
import {
  visibleFieldError,
  withFormErrorDisplay,
} from './with-form-error-display'

export function profileForm(
  save: (profile: { name: string }) => Promise<void>,
) {
  const name = reatomField('', {
    name: 'profile.name',
    validate: ({ value }) => (value.trim() ? '' : 'Enter a name'),
  })
  const form = reatomForm({ name }, { name: 'profile', onSubmit: save }).extend(
    withFormErrorDisplay(),
  )

  return {
    form,
    nameError: computed(() => visibleFieldError(name), 'profile.nameError'),
    alert: form.alertMessage,
  }
}
