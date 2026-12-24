import {
  atom,
  isConnected,
  withChangeHook,
  withConnectHook,
  type AtomLike,
  type Ext,
} from '@reatom/core'

/**
 * Atom extension that mirrors a string atom's value into `document.title`.
 *
 * The sync is connect-gated: it starts on the first subscriber (setting the
 * title at the end of the tick), tracks further changes while connected, and
 * stops on disconnect. When nothing subscribes, `document.title` is left
 * untouched. Safe on the server — it no-ops when `document` is undefined.
 *
 * Applicable to any `AtomLike<string>`, including a `computed` (the primary use
 * case: derive a title, then extend it with `withDocumentTitle()`).
 *
 * @example
 *   const title = computed(() => `${pageLabel()} | My App`, 'title').extend(
 *     withDocumentTitle(),
 *   )
 *   // document.title stays untouched until something subscribes to `title`.
 */
export const withDocumentTitle =
  <Target extends AtomLike<string>>(): Ext<Target> =>
  (target) => {
    // An atom, because each context has its own connection.
    const isSynced = atom(false, `${target.name}._isDocumentTitle`)
    return target.extend(
      withConnectHook(() => {
        if (typeof document === 'undefined') return
        isSynced.set(true)
        document.title = target()
        return () => void isSynced.set(false)
      }),
      withChangeHook((title) => {
        // The disconnect hook runs later than the last unsubscribe.
        if (isSynced() && isConnected(target)) document.title = title
      }),
    )
  }
