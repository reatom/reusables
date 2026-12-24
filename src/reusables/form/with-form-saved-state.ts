import {
  atom,
  getCalls,
  isAbort,
  isCausedBy,
  noop,
  withMiddleware,
  wrap,
  type Action,
  type Atom,
  type FieldAtom,
  type FormAtom,
  type GenericExt,
} from '@reatom/core'

export interface FieldValue {
  field: FieldAtom
  value: unknown
}

export interface SentValues {
  /** The form state, before a schema. */
  state: object
  fields: FieldValue[]
}

/**
 * Makes the sent values the initial values after a successful submit. Returns
 * the values that the last submit sent, or `null` when it sent nothing: its
 * validation runs or failed, or a reset came after it.
 */
export const saveSentValues = (
  form: FormAtom<any, any, any, any>,
): Atom<null | SentValues> => {
  // The fields whose initial value was set since the submit began. A set of an
  // equal value counts too, so comparing the values is not enough.
  const initialized = atom<FieldAtom[]>(
    [],
    `${form.name}._savedState.initialized`,
  )
  const watched = new WeakSet<FieldAtom>()
  const watchInitState = (field: FieldAtom) => {
    if (watched.has(field)) return
    watched.add(field)
    field.initState.extend(
      withMiddleware(
        () =>
          (next, ...params) => {
            if (params.length > 0 && !initialized().includes(field)) {
              initialized.set((list) => [...list, field])
            }
            return next(...params)
          },
        'read',
      ),
    )
  }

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
            form.fieldsList().map((field) => {
              watchInitState(field)
              return { field, value: field() }
            }),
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
      const input = form()
      const calls = next()
      // Not for a validation by hand, which can run during a submit.
      if (isCausedBy(form.validation.trigger, 0) && isCausedBy(form.submit)) {
        schemaInput.set(input)
      }
      return calls
    }),
  )

  const sent = atom<null | SentValues>(null, `${form.name}._savedState.sent`)
  // A newer submit aborts this one, also between two steps.
  const ignoreAbort = (error: unknown) => {
    if (!isAbort(error)) throw error
  }

  form.reset.extend(
    withMiddleware(() => (next, ...params) => {
      // The values are back at the initial ones, for example after
      // `resetOnSubmit`: nothing of the sent values is left to keep.
      sent.set(null)
      return next(...params)
    }),
  )

  form.submit.extend(
    withMiddleware(() => (next, ...params) => {
      form() // watches all fields from here on
      initialized.set([])
      sent.set(null)
      const calls = next(...params)
      const validated = getCalls(form.validation.trigger).at(-1)!.payload
      const submitted = calls.at(-1)!.payload

      validated
        .then(
          wrap((validState: object) => {
            const state = schemaInput() ?? validState
            sent.set({ state, fields: valuesOf.get(state)! })
          }),
          noop,
        )
        .catch(ignoreAbort)
      submitted
        .then(
          wrap(() => {
            const newer = initialized()
            for (const { field, value } of sent()?.fields ?? []) {
              if (!newer.includes(field)) field.initState.set(value)
            }
          }),
          noop,
        )
        .catch(ignoreAbort)
      return calls
    }),
  )

  return sent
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
    saveSentValues(form)
    return form
  }
