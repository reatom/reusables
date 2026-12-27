import {
  type Computed,
  computed,
  named,
  atom,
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

  const session = atom(0, `${name}.session`)
  const index = computed<{ generation: number; entries: Map<Key, Entry> }>(
    (previous) => {
      const generation = session()
      const prior =
        previous?.generation === generation ? previous.entries : undefined
      const next = new Map<Key, Entry>()
      for (const item of items()) {
        const key = identify(item)
        if (next.has(key))
          throw new Error(`${name}: duplicate key ${String(key)}`)

        // An old reader must stay empty if the same key returns.
        const current: Current =
          prior?.get(key)?.current ??
          computed(() => {
            const entry = index().entries.get(key)
            return entry?.current === current ? entry.item : undefined
          }, `${name}.current`)
        next.set(key, { item, current })
      }
      return { generation, entries: next }
    },
    `${name}.index`,
  )

  const models = computed<Map<Current, Row>>((previous) => {
    const next = new Map<Current, Row>()
    for (const [key, { current }] of index().entries) {
      next.set(
        current,
        previous?.has(current) ? previous.get(current)! : create(key, current),
      )
    }
    return next
  }, `${name}.models`)

  const rows = computed(() => Array.from(models().values()), name).extend(
    withMemo(),
    withDisconnectHook(() => {
      session.set((value) => value + 1)
    }),
  )
  return rows
}
