import { withCallHook, type FormAtom } from '@reatom/core'

/**
 * Form extension that focuses the first field that has a validation error and
 * an element after a failed submit.
 */
export const withFormAutoFocusOnError =
  () =>
  <T extends FormAtom<any, any, any>>(form: T): T => {
    form.submit.onReject.extend(
      withCallHook(() => {
        const errorField = form
          .fieldsList()
          .find((field) => !!field.validation().error && field.elementRef())

        errorField?.elementRef()?.focus()
      }),
    )

    return form
  }
