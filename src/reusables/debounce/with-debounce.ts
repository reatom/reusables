import {
  abortVar,
  action,
  atom,
  computed,
  noop,
  sleep,
  take,
  withMiddleware,
  wrap,
  type Action,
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
    const scheduled = atom<null | { params: Params }>(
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
            scheduled.set(null)
            const calls = next(...params)
            lastCall.set(calls.at(-1)!.payload)
            return calls
          },
        'read',
      ),
    )

    const waitRunning = async () => {
      while (target.pending() > 0) await wrap(take(target.pending))
    }

    // `spawn` in `flush` and `schedule`: when the page that scheduled the call
    // is left, its frame is aborted, and the last edit must still be saved.
    const flush = action(() => {
      const promise = abortVar.spawn(async () => {
        if (scheduled() && target.pending() > 0) await wrap(waitRunning())
        const call = scheduled()
        if (call) void target(...call.params)
        return await wrap(lastCall())
      })
      // `target.error()` has the error, also when nobody reads this promise.
      promise.catch(noop)
      return promise
    }, `${name}.flush`)

    const schedule = action((...params: Params) => {
      const call = scheduled.set({ params })
      void abortVar.spawn(async () => {
        await wrap(sleep(delayMs))
        await wrap(waitRunning())
        // A newer `schedule`, a `flush` or a `cancel` has replaced this call.
        if (scheduled() === call) void flush()
      })
    }, `${name}.schedule`)

    return {
      schedule,
      flush,
      cancel: action(() => {
        scheduled.set(null)
      }, `${name}.cancel`),
      isScheduled: computed(() => scheduled() !== null, `${name}.isScheduled`),
    }
  }
