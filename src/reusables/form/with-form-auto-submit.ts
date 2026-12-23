import {
  abortVar,
  action,
  addCallHook,
  atom,
  computed,
  isAbort,
  isCausedBy,
  sleep,
  take,
  withMemo,
  wrap,
  type Action,
  type FormAtom,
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
  <T extends FormInitState>(form: FormAtom<T, any, any>): FormAutoSubmitExt => {
    const waitAutoSubmit: FormAutoSubmitExt['waitAutoSubmit'] = action(
      async () => {
        const changes = computed(
          () => ({ values: form(), dirty: form.focus().dirty }),
          `${form.name}.waitAutoSubmit._changes`,
        ).extend(withMemo())

        let version = 0
        let handledVersion = 0
        let changedAt = 0
        let lastValues: unknown
        abortVar.subscribe(
          changes.subscribe(({ values, dirty }) => {
            // `dirty` alone goes to false when a save updates the initial values.
            if (values === lastValues && !dirty) return
            lastValues = values
            version++
            changedAt = Date.now()
          }),
        )

        // True while the server can have other values than the initial ones: after
        // a failure, a submit by hand, or a change during a submit. Then a form
        // that is not dirty must be sent too.
        const unsure = atom(
          form.submit.pending() > 0,
          `${form.name}.waitAutoSubmit._unsure`,
        )
        const resets = atom(0, `${form.name}.waitAutoSubmit._resets`)
        abortVar.subscribe(
          addCallHook(form.submit, () => {
            if (!isCausedBy(waitAutoSubmit)) unsure.set(true)
          }),
        )
        abortVar.subscribe(
          addCallHook(form.reset, () => {
            unsure.set(false)
            resets.set((count) => count + 1)
          }),
        )

        try {
          while (true) {
            if (
              version === handledVersion ||
              !(form.focus().dirty || unsure())
            ) {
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
            const resetsBefore = resets()
            unsure.set(true)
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

            if (result === 'saved' && resets() === resetsBefore) {
              for (const { field, value, init } of sent) {
                // A new initial value set during the submit wins.
                if (Object.is(field.initState(), init)) {
                  field.initState.set(value)
                }
              }
              if (version === handledVersion) unsure.set(false)
              // Let `changes` see the new initial values before the next check.
              await wrap(sleep())
            }

            // A submit by hand replaced this one, and its result is not known here.
            if (result === 'aborted' && form.submit.pending() > 0) {
              handledVersion = 0
            }
          }
        } catch (error) {
          if (!isAbort(error)) throw error
        }
      },
      `${form.name}.waitAutoSubmit`,
    )

    return { waitAutoSubmit }
  }
