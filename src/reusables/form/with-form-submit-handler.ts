import { action, type Action, type FormAtom } from '@reatom/core'

interface PreventableEvent {
  preventDefault(): void
}

interface FormSubmitHandlerConfig {
  /**
   * Skip submission when the form is not dirty.
   *
   * - `true` — silently skip
   * - `string` — skip and set the string as `form.submit.error`
   */
  requireDirty?: true | string
}

interface FormSubmitHandlerExt {
  handleSubmit: Action<[event?: PreventableEvent], void>
}

/**
 * Form extension that adds a `handleSubmit` action for event-driven submission
 * with an optional dirty-guard.
 *
 * @example
 *   const form = reatomForm(
 *   { name: '' },
 *   { onSubmit: async (s) => api.save(s) },
 *   ).extend(withFormSubmitHandler({ requireDirty: true }))
 *
 *   <form onSubmit={wrap(form.handleSubmit)}>
 */
export const withFormSubmitHandler =
  ({ requireDirty }: FormSubmitHandlerConfig = {}) =>
  <Params extends any[]>(
    // `submit` gets no parameters, so all of them must be optional.
    form: FormAtom<any, any, any, Params> &
      ([] extends Params ? unknown : never),
  ): FormSubmitHandlerExt => ({
    handleSubmit: action((event?: PreventableEvent) => {
      event?.preventDefault()
      if (requireDirty !== undefined && !form.focus().dirty) {
        if (typeof requireDirty === 'string') {
          form.submit.error.set(new Error(requireDirty))
        }
        return
      }
      form.submit(...([] as unknown[] as Params))
    }, `${form.name}.handleSubmit`),
  })
