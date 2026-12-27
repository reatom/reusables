# reatomRowsByKey

Keep a draft, selection or other local state with its row when a server sends a fresh array of records.

## `reatomRowsByKey(items, identify, create, name?)`

The result is a computed array of models in input order. A refresh with the same keys in the same order keeps the array reference. A reorder moves the models with their keys.

- `items()` reads a reactive array. Replace records when you edit them.
- `identify(item)` returns a unique key. Use a stable ID. Keys follow JavaScript `Map` equality. Duplicate keys throw before any model is created for that update.
- `create(key, current)` builds a model once per key while the key stays in the list. Read `current()` in a computed value or view to get the latest record. Reads inside `create` take a snapshot. They do not subscribe the list to those atoms.
- `name` sets the debug name.

### Example

```ts
import { atom, computed } from '@reatom/core'
import { reatomRowsByKey } from '#reatom/factory/reatom-rows-by-key'

const stock = atom([{ sku: 'A1', available: 12 }])
const rows = reatomRowsByKey(
  stock,
  (item) => item.sku,
  (sku, current) => {
    const quantity = atom(0)
    const enough = computed(() => quantity() <= (current()?.available ?? 0))
    return { sku, quantity, enough }
  },
)

const [row] = rows()
row.quantity.set(10)
stock.set([{ sku: 'A1', available: 9 }])
row.enough() // false
```

Use the same key for the view, such as `key={row.sku}` in React. This lets the renderer keep the input and its focus when the record changes.

### Row lifetime

When the list or a reader observes a removal, the removed row's `current()` returns `undefined`. If its key returns, it gets a new model. A removal and return between reads can look like one update. Keep the list subscribed to observe each published change.

After the last unsubscribe, Reatom queues cleanup. A new subscription before cleanup keeps the models. If the list still has no subscribers when cleanup runs, it drops its models and their readers return `undefined`. The next read builds new models. A read alone does not start a subscription. Keep resource cleanup in the model's own connection hooks.
