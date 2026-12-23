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

- A change made while a submit is running is sent after that submit ends.
- After a failed submit the form stays dirty and `form.submit.error()` has the
  reason. The next change starts a new attempt; the same values are not sent
  again by themselves.
