import {
  atom,
  getCalls,
  isCausedBy,
  noop,
  withMiddleware,
  wrap,
  type Action,
  type FieldAtom,
  type FormAtom,
  type GenericExt,
} from '@reatom/core'

interface FieldValue {
  field: FieldAtom
  value: unknown
}

/**
 * Form extension that makes the sent values the initial values after a
 * successful submit, so the form is not dirty. An edit made during the submit
 * stays dirty.
 *
 * @example
 *   const form = reatomForm({ name: '' }, { onSubmit }).extend(
 *     withFormSavedState(),
 *   )
 *   form.fields.name.change('Ada')
 *   await wrap(form.submit())
 *   form.focus().dirty // false
 */
export const withFormSavedState =
  (): GenericExt<FormAtom<any, any, any, any>> => (form) => {
    // An edit can come between the moment when the submit reads the form and the
    // moment when it calls `onSubmit`: a validation can be async. So keep the
    // field values of each form state. A state object belongs to one context.
    const valuesOf = new WeakMap<object, FieldValue[]>()
    form.extend(
      withMiddleware(
        () => (next) => {
          const state = next()
          if (!valuesOf.has(state)) {
            valuesOf.set(
              state,
              form.fieldsList().map((field) => ({ field, value: field() })),
            )
          }
          return state
        },
        'read',
      ),
    )

    // With a schema `onSubmit` gets the output of the schema. This is its input.
    const schemaInput = atom<null | object>(
      null,
      `${form.name}._savedState.schemaInput`,
    )
    const { triggerSchemaValidation } = form.validation as unknown as {
      triggerSchemaValidation: Action<[], unknown>
    }
    triggerSchemaValidation.extend(
      withMiddleware(() => (next) => {
        const calls = next()
        if (isCausedBy(form.validation.trigger, 0)) schemaInput.set(form())
        return calls
      }),
    )

    const sent = atom<Array<FieldValue & { init: unknown }>>(
      [],
      `${form.name}._savedState.sent`,
    )

    form.reset.extend(
      withMiddleware(() => (next, ...params) => {
        // The values are back at the initial ones, for example after
        // `resetOnSubmit`: nothing of the sent values is left to keep.
        sent.set([])
        return next(...params)
      }),
    )

    form.submit.extend(
      withMiddleware(() => (next, ...params) => {
        const calls = next(...params)
        const validated = getCalls(form.validation.trigger).at(-1)!.payload
        const submitted = calls.at(-1)!.payload

        validated.then(
          wrap((state: object) => {
            const values = valuesOf.get(schemaInput() ?? state)!
            sent.set(
              values.map((item) => ({ ...item, init: item.field.initState() })),
            )
          }),
          noop,
        )
        submitted.then(
          wrap(() => {
            for (const { field, value, init } of sent()) {
              // An initial value set during the submit wins.
              if (Object.is(field.initState(), init)) field.initState.set(value)
            }
          }),
          noop,
        )
        return calls
      }),
    )

    return form
  }
