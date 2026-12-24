# withFormAutoFocusOnError

Focuses the first field with a validation error after a failed submit.

## `withFormAutoFocusOnError()`

Creates a form extension that:

- listens to `form.submit.onReject`
- finds the first enabled field with an error for its current value and an element in `field.elementRef()`
- calls `field.elementRef().focus()`

### Returns

Form extension that can be used with `.extend()` and returns the original form.

### Example

```ts
import { reatomField, reatomForm } from '@reatom/core'
import { withFormAutoFocusOnError } from '#reatom/extension/with-form-auto-focus-on-error'

const form = reatomForm(
  {
    name: reatomField('', {
      validate: ({ value }) => (!value ? 'Required' : ''),
    }),
    email: reatomField('', {
      validate: ({ value }) => (!value ? 'Required' : ''),
    }),
  },
  {
    onSubmit: async (state) => {
      await api.save(state)
    },
  },
).extend(withFormAutoFocusOnError())

// Connect refs (example with DOM elements)
form.fields.name.elementRef.set({ focus: () => nameInput.focus() })
form.fields.email.elementRef.set({ focus: () => emailInput.focus() })
```
