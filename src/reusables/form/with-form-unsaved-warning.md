# withFormUnsavedWarning

Warns the user before leaving the page when the form has unsaved changes, using the browser's `beforeunload` event.

## The problem

When a user edits a form and accidentally closes the tab or navigates away, their unsaved changes are lost with no warning. Managing `beforeunload` listeners manually is error-prone — you need to wire them up in sync with the form lifecycle.

`withFormUnsavedWarning` adds a `beforeunload` listener that checks the form's dirty state and prevents the default browser action when unsaved changes are present.

## `withFormUnsavedWarning(checkUnsaved?)`

Creates a form extension that returns:

- `preventNavigation` action that calls `event.preventDefault()` when `checkUnsaved(form)` returns `true`
- `waitUnsavedWarning` action that registers the `beforeunload` listener via `onEvent`. Call in `reatomFactoryComponent` or a route loader.
- SSR-safe: `waitUnsavedWarning` skips the listener when `window` is not available

### Parameters

- `checkUnsaved` (optional): `(form: Form) => boolean` — predicate called on `beforeunload` to decide whether to warn. Defaults to `form => form.focus().dirty`.

### Returns

Extension object with:

- `preventNavigation`: `Action<[BeforeUnloadEvent], void>` — the listener itself. It runs for each `beforeunload` event, also when the form has no changes.
- `waitUnsavedWarning`: `Action<[], void>` — registers the `beforeunload` listener. Call in `reatomFactoryComponent` or a route loader.

### Example

```ts
import { reatomForm } from '@reatom/core'
import { withFormUnsavedWarning } from '#reatom/extension/with-form-unsaved-warning'

const settingsForm = reatomForm(
  { name: '', email: '' },
  {
    onSubmit: async (state) => {
      await api.saveSettings(state)
    },
  },
).extend(withFormUnsavedWarning())

// in reatomFactoryComponent or route loader:
settingsForm.waitUnsavedWarning()

// With custom check:
const profileForm = reatomForm(
  { bio: '' },
  { onSubmit: async (state) => await api.saveProfile(state) },
).extend(withFormUnsavedWarning((form) => form.fields.bio.focus().dirty))

// in reatomFactoryComponent or route loader:
profileForm.waitUnsavedWarning()
```

### Navigation inside the app

A route change does not send `beforeunload`, so this extension does not see it.
Check the form where you navigate:

```ts
const leave = action(() => {
  if (settingsForm.focus().dirty && !confirm('Discard the changes?')) return
  homeRoute.go()
}, 'leave')
```
