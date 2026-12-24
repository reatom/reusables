# withFormErrorDisplay

Show a validation message next to its field. Use the form alert for failures such as a lost connection.

## `withFormErrorDisplay(isHandled?)`

```ts
const form = reatomForm({ name }, { onSubmit: save }).extend(
  withFormErrorDisplay(),
)

const inline = visibleFieldError(form.fields.name)
const alert = form.alertMessage()
```

Read both values in a reactive view. Connect the inline message to the input with `aria-describedby`. Put the alert in a single element with `role="alert"`.

### Returns

`form.alertMessage()` returns the submit error message or `undefined`. If validation rejects the submit with a field message, the extension remembers that rejection. Editing the field can clear the inline message while the submit error still exists. The alert stays empty for that rejection.

A form-wide validation error appears in the alert. A request failure stays visible even if another field becomes invalid. A successful submit or a reset clears the submit error.

Core rejects a submit with the first schema issue. If a field issue comes first, the alert cannot show a later issue for the whole form. Put form-wide checks that need their own message in `validateBeforeSubmit`. They run after the fields pass validation.

The extension compares messages. A form-wide issue with the same text as a field issue does not appear in the alert, so give it its own text.

### Server validation

Pass a predicate when your application maps a server error to a field. It runs on rejection. Return `true` only if another part of the view explains the failure.

```ts
withFormErrorDisplay((error) => error instanceof UsernameTakenError)
```

A field with a validator hides the server message after an edit. A field without a validator or a form schema keeps it, so clear it yourself:

```ts
username.extend(
  withChangeHook(() => {
    username.validation.clearErrors('submission')
  }),
)
```

## `visibleFieldError(field)`

Returns the first error message when the field has validated its current value. Otherwise it returns `undefined`. With `keepErrorOnChange`, a field can retain a message for the value the user just replaced. Use this helper to hide it until validation runs again.

For a schema issue on a whole field array, render `tags.validation().error` beside the list. Core triggers the individual fields during submit. The array itself can have a schema error while its `triggered` flag is false.
