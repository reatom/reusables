import {
  action,
  isAbort,
  sleep,
  take,
  wrap,
  type Action,
  type Form,
  type FormInitState,
} from '@reatom/core'

interface FormAutoSubmitOptions {
  debounceMs?: number
}

interface FormAutoSubmitExt {
  waitAutoSubmit: Action<[], Promise<void>>
}

/**
 * Form extension that automatically submits after changes settle.
 *
 * Returns a `waitAutoSubmit` action that should be called in
 * `reatomFactoryComponent` or a route loader. The action loops forever, waiting
 * until the values stop changing, and submitting.
 *
 * @example
 *   const form = reatomForm({ name: '' }, { onSubmit }).extend(
 *     withFormAutoSubmit({ debounceMs: 500 }),
 *   )
 *   // in reatomFactoryComponent or route loader:
 *   form.waitAutoSubmit()
 */
export const withFormAutoSubmit =
  ({ debounceMs = 300 }: FormAutoSubmitOptions = {}) =>
  <T extends FormInitState>(form: Form<T>): FormAutoSubmitExt => {
    return {
      waitAutoSubmit: action(async () => {
        let handled = form()

        try {
          while (true) {
            if (form() === handled) await wrap(take(form))

            const values = form()
            await wrap(sleep(debounceMs))
            if (form() !== values) continue

            handled = values
            if (!form.focus().dirty) continue

            // After a failure the form stays dirty and `submit.error` has the
            // reason. The next change starts a new attempt.
            const saved = await wrap(
              form.submit().then(
                () => true,
                () => false,
              ),
            )
            if (saved) form.init(values)
          }
        } catch (error) {
          if (!isAbort(error)) throw error
        }
      }, `${form.name}.waitAutoSubmit`),
    }
  }
