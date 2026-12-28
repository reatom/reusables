import {
  type Computed,
  computed,
  named,
  atom,
  isConnected,
  peek,
  withDisconnectHook,
  withMemo,
} from '@reatom/core'

/** Keep each row model while its key stays in the observed list. */
export const reatomRowsByKey = <Item, Key, Row>(
  items: () => readonly Item[],
  identify: (item: Item) => Key,
  create: (key: Key, current: Computed<Item | undefined>) => Row,
  name: string = named('reatomRowsByKey'),
) => {
  type Current = Computed<Item | undefined>
  type Entry = { item: Item; current: Current }

  const clearing = atom(false, `${name}.clearing`)
  const index = computed<Map<Key, Entry>>((previous) => {
    const next = new Map<Key, Entry>()
    if (clearing()) return next
    for (const item of items()) {
      const key = identify(item)
      if (next.has(key))
        throw new Error(`${name}: duplicate key ${String(key)}`)

      // An old reader must stay empty if the same key returns.
      const current: Current =
        previous?.get(key)?.current ??
        computed(() => {
          const entry = index().get(key)
          return entry?.current === current ? entry.item : undefined
        }, `${name}.current`)
      next.set(key, { item, current })
    }
    return next
  }, `${name}.index`)

  const models = computed<Map<Current, Row>>((previous) => {
    const next = new Map<Current, Row>()
    for (const [key, { current }] of index()) {
      next.set(
        current,
        previous?.has(current)
          ? previous.get(current)!
          : peek(create, key, current),
      )
    }
    return next
  }, `${name}.models`)

  const rows = computed(() => Array.from(models().values()), name).extend(
    withMemo(),
    withDisconnectHook((target) => {
      // Disconnect runs in the effect queue. A new subscriber may already exist.
      if (isConnected(target)) return
      clearing.set(true)
      try {
        // Drop the cached array and both maps without reading the source.
        peek(target)
      } finally {
        clearing.set(false)
      }
    }),
  )
  return rows
}
