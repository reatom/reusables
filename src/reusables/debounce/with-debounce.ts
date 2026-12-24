import {
  abortVar,
  action,
  atom,
  computed,
  isAbort,
  noop,
  sleep,
  withCallHook,
  withMiddleware,
  wrap,
  type Action,
  type Atom,
  type AsyncExt,
  type Computed,
  type Ext,
} from '@reatom/core'

/** Extension interface for withDebounce. */
export interface DebounceExt<Params extends any[], Payload> {
  /** Calls the action after `delayMs` without a new `schedule`. */
  schedule: Action<Params, void>
  /**
   * Makes the scheduled call now, or after a call that still runs. Returns the
   * promise of the last call.
   */
  flush: Action<[], Promise<Payload | undefined>>
  /** Drops the scheduled call. A call that runs goes on. */
  cancel: Action<[], void>
  isScheduled: Computed<boolean>
}

interface Scheduled<Params, Payload> {
  params: Params
  /** The delay has ended or was skipped: call as soon as no call runs. */
  isDue: boolean
  /** The promises that `flush` gave out for this call. */
  flushes: Array<(result: undefined | Promise<Payload>) => void>
}

/**
 * Extension for an async action: delays the call until `schedule` stops, and
 * makes one call at a time. Needs `withAsync` before it.
 *
 * @example
 *   const save = action(async (text: string) => {
 *     await wrap(api.save(text))
 *   }, 'save').extend(withAsync(), withDebounce(500))
 *
 *   input.oninput = wrap(() => save.schedule(input.value))
 *   input.onblur = wrap(() => save.flush())
 */
export const withDebounce =
  <Params extends any[], Payload>(
    delayMs = 300,
  ): Ext<
    Action<Params, Promise<Payload>> & AsyncExt<Params, Payload>,
    DebounceExt<Params, Payload>
  > =>
  (target) => {
    const { name } = target
    const scheduled = atom<null | Scheduled<Params, Payload>>(
      null,
      `${name}._scheduled`,
    )
    const lastCall = atom<undefined | Promise<Payload>>(
      undefined,
      `${name}._lastCall`,
    )

    target.extend(
      withMiddleware(
        () =>
          (next, ...params) => {
            // Each call is newer than the scheduled one, so it replaces it.
            const replaced = scheduled()
            scheduled.set(null)
            const settle = (promise: Promise<Payload>) => {
              for (const resolve of replaced?.flushes ?? []) resolve(promise)
            }
            try {
              const calls = next(...params)
              const promise = calls.at(-1)!.payload
              lastCall.set(promise)
              settle(promise)
              return calls
            } catch (error) {
              // The action failed before its promise: `flush` must fail too.
              const failed = Promise.reject(error)
              failed.catch(noop)
              if (!isAbort(error)) lastCall.set(failed)
              settle(failed)
              throw error
            }
          },
        'read',
      ),
    )

    // `spawn` here and in `schedule`: when the page that scheduled the call is
    // left, its frame is aborted, and the last edit must still be saved.
    const callIfDue = () => {
      const call = scheduled()
      if (call?.isDue && target.pending() === 0) {
        void abortVar.spawn(() => {
          try {
            target(...call.params)
          } catch (error) {
            // Nobody can catch it here, so it ends like a rejected promise.
            // `onReject` counts one pending call down, so count it up first.
            if (!isAbort(error)) {
              const pending = target.pending as Atom<number>
              pending.set((count) => count + 1)
              target.onReject(error, call.params)
            }
          }
        })
      }
    }
    target.onSettle.extend(withCallHook(callIfDue))

    const schedule = action((...params: Params) => {
      const flushes = scheduled()?.flushes ?? []
      const call = scheduled.set({ params, isDue: false, flushes })
      void abortVar.spawn(async () => {
        await wrap(sleep(delayMs))
        // A newer `schedule`, a `flush` or a `cancel` has replaced this call.
        if (scheduled() !== call) return
        scheduled.set({ params, isDue: true, flushes })
        callIfDue()
      })
    }, `${name}.schedule`)

    const flush = action(() => {
      const call = scheduled()
      const promise = new Promise<Payload | undefined>((resolve) => {
        if (!call) return resolve(lastCall())
        const flushes = [...call.flushes, resolve]
        scheduled.set({ ...call, isDue: true, flushes })
        callIfDue()
      })
      // `target.error()` has the error, also when nobody reads this promise.
      promise.catch(noop)
      return promise
    }, `${name}.flush`)

    return {
      schedule,
      flush,
      cancel: action(() => {
        const call = scheduled()
        scheduled.set(null)
        for (const resolve of call?.flushes ?? []) resolve(lastCall())
      }, `${name}.cancel`),
      isScheduled: computed(() => scheduled() !== null, `${name}.isScheduled`),
    }
  }
