import {
  atom,
  computed,
  effect,
  named,
  sleep,
  withConnectHook,
  wrap,
  type AtomLike,
} from '@reatom/core'

export const reatomLoadingIndicator = (
  loading: AtomLike<boolean>,
  {
    delayMs = 300,
    minVisibleMs = 800,
    name = named('loadingIndicator'),
  }: { delayMs?: number; minVisibleMs?: number; name?: string } = {},
) => {
  const shown = atom(false, `${name}._shown`)
  return computed(() => shown(), name).extend(
    withConnectHook(() => {
      // The effect cancels a pending show or hide when loading changes.
      let since: number | undefined
      effect(async () => {
        if (loading()) {
          if (since !== undefined) return
          if (delayMs > 0) await wrap(sleep(delayMs))
          since = performance.now()
          shown.set(true)
        } else if (since !== undefined) {
          const remaining = minVisibleMs - (performance.now() - since)
          if (remaining > 0) await wrap(sleep(remaining))
          since = undefined
          shown.set(false)
        }
      }, `${name}._watch`)
      return () => {
        shown.set(false)
      }
    }),
  )
}
