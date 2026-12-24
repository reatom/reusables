# withFormSavedState

Form extension that makes the sent values the initial values after a successful submit.

## `withFormSavedState()`

In Reatom a form stays dirty after a submit, because its initial values do not change. With this extension the form is dirty only when it has a value that was not saved. It has no options and adds no methods.

### Example

```ts
import { reatomForm, wrap } from '@reatom/core'
import { withFormSavedState } from '#reatom/extension/with-form-saved-state'

const profileForm = reatomForm(
  { name: '', city: '' },
  {
    onSubmit: async (state) => {
      await wrap(api.saveProfile(state))
    },
  },
).extend(withFormSavedState())

profileForm.fields.name.change('Ada')
await wrap(profileForm.submit())

profileForm.focus().dirty // false
profileForm.reset() // keeps 'Ada', the saved name
```

### What happens after a submit

- The values that the submit sent become the initial values. What `onSubmit`
  returns is not used.
- An edit made during the save stays, and its field is dirty. This is so also
  when the edit goes back to the value from before the save.
- A failed submit or a failed validation changes nothing.
- When a second submit replaces the first one, only the second one counts.
- An initial value that you set after the call of `submit` stays, for example with
  `form.init`. This is so also when it equals the old one.
- With `resetOnSubmit` the form is emptied as before, and the initial values do
  not change.

### When the server changes the values

A server can return other values than it got, for example without spaces. Set
them after the submit. The fields that are not dirty now were not edited during
the save, so they can take the new value:

```ts
const save = action(async () => {
  const saved = await wrap(profileForm.submit())
  const unedited = profileForm
    .fieldsList()
    .filter((field) => !field.focus().dirty)
  profileForm.init(saved)
  for (const field of unedited) field.reset()
}, 'save')
```

`onSubmit` must return the values for this. Leave field arrays out of them:
`init` makes new items for an array.

### Notes

- Use `@reatom/core` 1001.0.0 or later.
- With a schema the field values are kept, not the output of the schema.
- Items of a field array are saved like other fields. Which items the array has
  is not saved: in Reatom, adding or removing an item does not make a form
  dirty.
- After a failed or replaced submit nobody knows what the server has. `dirty`
  then compares with the last save that succeeded.
- `withFormAutoSubmit` includes this extension. You can use both.
