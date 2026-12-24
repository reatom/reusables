import {
  action,
  sleep,
  withAbort,
  withAsync,
  withConnectHook,
  wrap,
  type AtomLike,
  type GenericExt,
} from '@reatom/core'

/**
 * Subscribes to a signal and calls `refetch` on it, optionally with how long to
 * wait for more signals. Returns the unsubscribe.
 */
export type RefetchSource = (refetch: (delayMs?: number) => void) => () => void

type Retryable = AtomLike & { retry: () => unknown }

/**
 * Extension that refetches the target on external signals while it is
 * connected: a window focus, a WebSocket message, an app returning from the
 * background.
 *
 * Signals that come during a wait collapse into one refetch: each one restarts
 * the wait with its own delay. A signal without a delay refetches at once.
 * Disconnect unsubscribes every source and drops a refetch still waiting.
 *
 * Calls `target.retry()` by default; pass `refetch` for a target without one.
 */
export function withRefetchOn<Target extends Retryable>(
  sources: RefetchSource[],
): GenericExt<Target>
export function withRefetchOn<Target extends AtomLike>(
  sources: RefetchSource[],
  options: { refetch: () => unknown },
): GenericExt<Target>
export function withRefetchOn<Target extends AtomLike>(
  sources: RefetchSource[],
  options?: { refetch: () => unknown },
): GenericExt<Target> {
  return (target) => {
    // The first overload holds `retry` to a target that has it.
    const refetch =
      options?.refetch ?? (() => (target as unknown as Retryable).retry())

    target.extend(
      withConnectHook(() => {
        const refetchAfter = action(async (delayMs = 0) => {
          if (delayMs > 0) await wrap(sleep(delayMs))
          await wrap(refetch())
        }, `${target.name}._refetchOn`).extend(withAbort(), withAsync())

        // A source calls back outside any frame. Bound to the connection's
        // frame, a refetch still waiting dies with it.
        const schedule = wrap((delayMs?: number) => void refetchAfter(delayMs))
        const offs: Array<() => void> = []
        for (const source of sources) {
          try {
            offs.push(source(schedule))
          } catch (error) {
            // The other sources still work and get their unsubscribe.
            console.error(`withRefetchOn: a source of "${target.name}"`, error)
          }
        }

        return () => {
          for (const off of offs) off()
        }
      }),
    )

    return target
  }
}
