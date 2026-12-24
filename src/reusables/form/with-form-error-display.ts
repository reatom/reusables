import {
  atom,
  computed,
  withCallHook,
  type FieldValidation,
  type FormAtom,
} from '@reatom/core'

/** Read the first error only while validation applies to the current value. */
export function visibleFieldError(field: { validation(): FieldValidation }) {
  const { triggered, error } = field.validation()
  return triggered ? error : undefined
}

/** Keep field messages out of the form alert, even after the user edits a field. */
export const withFormErrorDisplay =
  (isHandled?: (error: Error) => boolean) =>
  <Result, Params extends any[]>(form: FormAtom<any, any, Result, Params>) => {
    const handled = atom<Error | undefined>(
      undefined,
      `${form.name}.handledError`,
    )

    form.submit.onReject.extend(
      withCallHook(() => {
        const error: Error | undefined = form.submit.error()
        if (!error) return
        // Core forwards the validation rejection to submit. A request can fail
        // while the user is editing another field with its own validation errors.
        const fieldError =
          form.validation.trigger.error() === error &&
          (form
            .validation()
            .errors.some((issue) => issue.message === error.message) ||
            form
              .fieldArraysList()
              .some((array) => array.validation().error === error.message))
        handled.set(fieldError || isHandled?.(error) ? error : undefined)
      }),
    )

    const alertMessage = computed<string | undefined>(() => {
      const error = form.submit.error()
      return error === handled() ? undefined : error?.message
    }, `${form.name}.alertMessage`)

    return { alertMessage }
  }
