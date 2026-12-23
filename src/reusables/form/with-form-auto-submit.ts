import {
  abortVar,
  action,
  addCallHook,
  computed,
  isAbort,
  sleep,
  take,
  withMemo,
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
        const changes = computed(
          () => ({ values: form(), dirty: form.focus().dirty }),
          `${form.name}.waitAutoSubmit._changes`,
        ).extend(withMemo())

        let version = 0
        let handledVersion = 0
        let changedAt = 0
        abortVar.subscribe(
          changes.subscribe(() => {
            version++
            changedAt = Date.now()
          }),
        )

        let resets = 0
        abortVar.subscribe(addCallHook(form.reset, () => void resets++))

        try {
          while (true) {
            if (version === handledVersion || !form.focus().dirty) {
              await wrap(take(changes))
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

            handledVersion = version
            const resetsBefore = resets
            const sent = form.fieldsList().map((field) => ({
              field,
              value: field(),
              init: field.initState(),
            }))
            const result = await wrap(
              form.submit().then(
                () => 'saved' as const,
                (error) => (isAbort(error) ? 'aborted' : 'failed'),
              ),
            )

            if (result === 'saved' && resets === resetsBefore) {
              for (const { field, value, init } of sent) {
                // A new initial value set during the submit wins.
                if (Object.is(field.initState(), init)) {
                  field.initState.set(value)
                }
              }
            }

            // A submit by hand replaced this one, and its result is not known here.
            if (result === 'aborted' && form.submit.pending() > 0) {
              handledVersion = 0
            }
          }
        } catch (error) {
          if (!isAbort(error)) throw error
        }
      }, `${form.name}.waitAutoSubmit`),
    }
  }
