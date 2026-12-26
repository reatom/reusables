import {
  abortVar,
  action,
  atom,
  computed,
  isShallowEqual,
  MAX_SAFE_TIMEOUT,
  sleep,
  wrap,
  type Action,
  type Computed,
  type Ext,
} from '@reatom/core'

/** Options for {@link withDoubleCheck}. */
export interface DoubleCheckOptions {
  /** How long the question stays, in ms. `Infinity` keeps it until an answer. */
  timeoutMs?: number
}

/** Extension interface for withDoubleCheck. */
export interface DoubleCheckExt<Params extends any[], Payload> {
  /**
   * The first press only asks. A second one with the same params calls the
   * action and returns its result.
   */
  press: Action<Params, Payload | undefined>
  /** The params that wait for the second press, or `null`. */
  asking: Computed<null | Params>
  /** Stops asking without a call. */
  cancel: Action<[], void>
}

/**
 * Extension for an action that must not run by accident: `press` asks first and
 * calls the action on the second press. The question goes away after
 * `timeoutMs`.
 *
 * @example
 *   const remove = action((id: string) => {
 *     items.set((list) => list.filter((item) => item.id !== id))
 *   }, 'remove').extend(withDoubleCheck({ timeoutMs: 3000 }))
 *
 *   remove.press('a') // asks
 *   remove.asking() // ['a']
 *   remove.press('b') // asks for the other item
 *   remove.press('b') // removes it
 */
export const withDoubleCheck =
  <Params extends any[], Payload>({
    timeoutMs = 5000,
  }: DoubleCheckOptions = {}): Ext<
    Action<Params, Payload>,
    DoubleCheckExt<Params, Payload>
  > =>
  (target) => {
    const { name } = target
    const question = atom<null | Params>(null, `${name}._question`)

    const press = action((...params: Params) => {
      if (isShallowEqual(question(), params)) {
        question.set(null)
        return target(...params)
      }
      question.set(params)
      if (timeoutMs !== Infinity) {
        // `spawn`: the question must also end when the page that asked is left.
        void abortVar.spawn(async () => {
          await wrap(sleep(Math.min(timeoutMs, MAX_SAFE_TIMEOUT)))
          // A newer question has its own params array and its own timeout.
          if (question() === params) question.set(null)
        })
      }
      return undefined
    }, `${name}.press`)

    return {
      press,
      asking: computed(() => question(), `${name}.asking`),
      cancel: action(() => {
        question.set(null)
      }, `${name}.cancel`),
    }
  }
