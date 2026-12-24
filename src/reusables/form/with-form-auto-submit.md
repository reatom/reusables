# withFormAutoSubmit

Auto-submits a Reatom form after the user stops changing fields for a short time.

## `withFormAutoSubmit(options?)`

Creates a form extension that returns a `waitAutoSubmit` action. Call it in
`reatomFactoryComponent` or a route loader — it loops forever, watching for
form changes, waiting until they stop, and submitting.

### Parameters

| Parameter    | Type     | Description                                                    |
| ------------ | -------- | -------------------------------------------------------------- |
| `debounceMs` | `number` | Time without changes before the submit, in ms (default: `300`) |

### Returns

Extension object with:

- `waitAutoSubmit`: `Action<[], Promise<void>>` — starts the auto-submit loop. Call in `reatomFactoryComponent` or a route loader.

### Example

```ts
import { reatomForm } from '@reatom/core'
import { withFormAutoSubmit } from '#reatom/extension/with-form-auto-submit'

const profileForm = reatomForm(
  { name: '', email: '' },
  {
    onSubmit: async (state) => {
      await api.saveProfile(state)
    },
  },
).extend(withFormAutoSubmit({ debounceMs: 500 }))

// in reatomFactoryComponent or route loader:
profileForm.waitAutoSubmit()
```

### Notes

- Use `@reatom/core` 1001.0.0 or later.
- A submit waits until one that already runs has ended, also one started by
  hand. A change made during a submit is sent after it.
- After a success the sent values become the initial values of their fields, so
  the form is no longer dirty. This is so also for a submit by hand:
  `withFormSavedState` is a part of this extension.
- After a failure `form.submit.error()` has the reason, and the initial values
  do not change. So the form stays dirty, except when the failed values are the
  initial ones: show the error, not only `dirty`.
- The next change after a failure starts a new attempt, also a change back to
  the initial value. The same values are not sent again by themselves.
- With `resetOnSubmit` a change made during a submit is lost, because Reatom
  resets the form when the submit ends.
- `onSubmit` must work with only the form state. A form with more
  required submit parameters does not fit.
- Adding or removing an item of a field array does not make a form dirty in
  Reatom, so it does not start a submit.
