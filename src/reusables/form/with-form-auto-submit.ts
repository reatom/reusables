import {
  abortVar,
  action,
  addCallHook,
  atom,
  computed,
  context,
  isAbort,
  isDeepEqual,
  sleep,
  take,
  withMemo,
  wrap,
  type Action,
  type FormAtom,
  type FormInitState,
} from '@reatom/core'

import { saveSentValues } from './with-form-saved-state'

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
  <T extends FormInitState, Params extends any[]>(
    // `submit` gets no parameters, so all of them must be optional.
    form: FormAtom<T, any, any, Params> & ([] extends Params ? unknown : never),
  ): FormAutoSubmitExt => {
    const sent = saveSentValues(form)
    const noParams = [] as unknown[] as Params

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

        // True while the server can have other values than the form: during a
        // submit, after a failure, or after a change during a submit. Then a
        // form that is not dirty must be sent too.
        const unsure = atom(
          form.submit.pending() > 0,
          `${form.name}.waitAutoSubmit._unsure`,
        )
        // A submit can send a newer version than the one at its start, because
        // an async validation comes first. A submit by hand counts too.
        const isSent = () => {
          const last = sent()
          const fields = form.fieldsList()
          const same =
            last?.fields.length === fields.length &&
            last.fields.every(
              ({ field, value }, index) =>
                field === fields[index] && Object.is(field(), value),
            ) &&
            // An empty list or group has no fields.
            isDeepEqual(form(), last.state)
          if (same) handledVersion = version
          return same
        }
        // A hook gets the calls of all contexts, and this loop belongs to one.
        const frame = context()
        const onCall = (target: Action<any[], any>, listener: () => void) =>
          abortVar.subscribe(
            addCallHook(target, () => {
              if (context() === frame) listener()
            }),
          )
        let submitted: unknown
        onCall(form.submit, () => {
          submitted = form()
          unsure.set(true)
        })
        // After a reset there are no sent values, and nothing to send.
        onCall(form.submit.onFulfill, () =>
          unsure.set(!isSent() && sent() !== null),
        )
        // The server can have the values also after a failure, so `unsure` stays.
        onCall(form.submit.onReject, () => {
          // The validation failed. The same values would fail again.
          if (!sent() && form() === submitted) handledVersion = version
          else isSent()
        })
        onCall(form.reset, () => unsure.set(false))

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
              // Let the result reach `unsure` before the next check.
              await wrap(sleep())
              continue
            }

            handledVersion = version
            const isAborted = await wrap(
              form.submit(...noParams).then(() => false, isAbort),
            )
            // Let `changes` see the new initial values before the next check.
            await wrap(sleep())

            // A submit by hand replaced this one, and its result is not known here.
            if (isAborted && form.submit.pending() > 0) {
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
