import type { StandardSchemaV1 } from '@standard-schema/spec'

import {
  withMiddleware,
  type Atom,
  type GenericExt,
  type OverloadParameters,
} from '@reatom/core'

// Atom.set's method overloads are bivariant; the set property rejects narrower atom states.
export const withSchema = <State>(
  schema: StandardSchemaV1<State, NoInfer<State>>,
): GenericExt<Atom<State> & { set: (value: State) => State }> =>
  withMiddleware<Atom<State>>(
    (target) =>
      (next, ...updates: [] | OverloadParameters<Atom<State>['set']>) => {
        if (updates.length === 0) {
          return next()
        }

        const [update, ...rest] = updates as unknown[]
        const candidate: unknown =
          typeof update === 'function'
            ? Reflect.apply(update, undefined, [target()])
            : update
        const result = schema['~standard'].validate(candidate)
        if ('then' in result) {
          // Handle a later rejection too, after the caller receives the synchronous error.
          void result.catch(() => {})
          throw new TypeError(
            `Async schema validation is not supported for atom "${target.name}"`,
          )
        }
        if (result.issues) {
          throw Object.assign(
            new Error(`Schema validation failed for atom "${target.name}"`),
            {
              issues: result.issues,
            },
          )
        }

        const { value } = result
        // A callable output is a value, not another updater.
        const checked = typeof value === 'function' ? () => value : value
        return next(...([checked, ...rest] as unknown as [State]))
      },
    // Outside cacheMiddleware: throwing inside it would persist the error on the atom.
    'read',
  )
