# withFormScrollToError

A list of rows can have one error for the whole section. Mark its message as a focus target so the user can reach it from the submit button.

## `withFormScrollToError(getRoot)`

```ts
const order = reatomForm(fields, { onSubmit: save }).extend(
  withFormScrollToError(() => formRef.current),
)
```

Return the element that contains this form, or `null` when it is unmounted. The extension searches inside that element on the next animation frame after a rejected submit.

- Set `aria-invalid="true"` on an invalid control. Use `aria-describedby` to connect it to its message.
- For a section, render a focusable message only while the error applies.

```html
<p data-form-error tabindex="-1">Add at least one delivery address.</p>
```

The first visible marker in document order gets focus. The browser centers it and skips smooth scrolling when the user requests reduced motion. Hidden, inert and disabled targets are skipped. The extension ignores unmarked alerts.

### Returns

The original form. The extension adds no methods. On the server it skips the DOM lookup.

Use `withFormAutoFocusOnError` when every field has an element reference and you want field order. Choose one focus handler per form.
