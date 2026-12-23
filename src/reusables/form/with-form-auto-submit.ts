import {
  abortVar,
  action,
  addCallHook,
  isAbort,
  isCausedBy,
  noop,
  sleep,
  take,
  wrap,
  type Action,
  type FieldAtom,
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
        let version = 0
        let handledVersion = 0
        let changedAt = 0
        let sent: Array<{ field: FieldAtom; value: unknown; init: unknown }> =
          []

        abortVar.subscribe(
          form.subscribe(() => {
            version++
            changedAt = Date.now()
          }),
        )

        // These are the values that `onSubmit` gets: validation has just passed.
        abortVar.subscribe(
          addCallHook(form.validation.trigger.onFulfill, () => {
            if (!isCausedBy(form.submit)) return
            sent = form.fieldsList().map((field) => ({
              field,
              value: field(),
              init: field.initState(),
            }))
          }),
        )

        // Also for a submit by hand. A field that was reset or got a new initial
        // value during the submit keeps it.
        abortVar.subscribe(
          addCallHook(form.submit.onFulfill, () => {
            for (const { field, value, init } of sent) {
              if (field.focus().dirty && Object.is(field.initState(), init)) {
                field.initState.set(value)
              }
            }
          }),
        )

        try {
          while (true) {
            if (version === handledVersion || !form.focus().dirty) {
              await wrap(take(form))
              continue
            }

            const left = changedAt + debounceMs - Date.now()
            if (left > 0) {
              await wrap(sleep(left))
              continue
            }

            // A new submit would abort the one that runs.
            if (form.submit.pending() > 0) {
              await wrap(take(form.submit.pending))
              continue
            }

            // After a failure the form stays dirty and `submit.error` has the
            // reason. The next change starts a new attempt.
            handledVersion = version
            await wrap(form.submit().catch(noop))
          }
        } catch (error) {
          if (!isAbort(error)) throw error
        }
      }, `${form.name}.waitAutoSubmit`),
    }
  }
