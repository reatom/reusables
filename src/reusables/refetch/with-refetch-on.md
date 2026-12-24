# withRefetchOn

Extension that refetches an async resource on external signals while it is connected: the user coming back to the tab, a WebSocket message, a mobile app returning from the background.

## `withRefetchOn(sources, options?)`

Each source subscribes to one signal and calls `refetch` when it fires. Signals that come during a wait collapse into one refetch: every call restarts the wait with its own delay, and the latest one wins. On disconnect the extension unsubscribes every source and drops a refetch still waiting.

### Parameters

| Parameter         | Type              | Default          | Description                                       |
| ----------------- | ----------------- | ---------------- | ------------------------------------------------- |
| `sources`         | `RefetchSource[]` | —                | Signals to refetch on                             |
| `options.refetch` | `() => unknown`   | `target.retry()` | What to run instead, for a target without `retry` |

```ts
type RefetchSource = (refetch: (delayMs?: number) => void) => () => void
```

A source gets `refetch` and returns its unsubscribe. `delayMs` defaults to `0`: refetch right away.

### Example

```ts
import { computed, withAsyncData, wrap } from '@reatom/core'
import {
  withRefetchOn,
  type RefetchSource,
} from '#reatom/extension/with-refetch-on'

const onTabReturn: RefetchSource = (refetch) => {
  const onChange = () => {
    if (document.visibilityState === 'visible') refetch()
  }
  document.addEventListener('visibilitychange', onChange)
  return () => document.removeEventListener('visibilitychange', onChange)
}

const todos = computed(async () => {
  const response = await wrap(fetch('/api/todos'))
  return await wrap(response.json())
}, 'todos').extend(
  withAsyncData({ initState: [] }),
  withRefetchOn([onTabReturn]),
)
```

### Several signals, one refetch

Give each source a delay. When a reconnecting socket and a return to the tab fire together, the resource fetches once. A source without a delay starts its request at once, so a later signal makes a second one:

```ts
const onTodosChanged: RefetchSource = (refetch) => {
  const onMessage = (event: MessageEvent<string>) => {
    if (event.data === 'todos.changed') refetch(300)
  }
  socket.addEventListener('message', onMessage)
  return () => socket.removeEventListener('message', onMessage)
}
const onTabReturn: RefetchSource = (refetch) => {
  const onChange = () => {
    if (document.visibilityState === 'visible') refetch(300)
  }
  document.addEventListener('visibilitychange', onChange)
  return () => document.removeEventListener('visibilitychange', onChange)
}

todos.extend(withRefetchOn([onTodosChanged, onTabReturn]))
```

Extending the same resource with `withRefetchOn` twice gives two independent debounces, so two refetches for that case: pass all sources to one call.

### A target without `retry`

Pass `refetch` to run something else, such as bumping a version atom that several resources read:

```ts
const todosVersion = atom(0, 'todosVersion')
todosVersion.extend(
  withRefetchOn([onTodosChanged], {
    refetch: () => todosVersion.set((version) => version + 1),
  }),
)
```

### Notes

- An error of one source goes to `console.error`, and the other sources still work.
- Sources are subscribed only while the target is connected, so a resource nobody reads doesn't refetch.
- A source may call `refetch` from any callback (a DOM event, a socket, a timer): the refetch runs in the frame the target connected in.
- A failed refetch rejects like any other: the resource's `error()` shows it.
- On React Native, write the source over `AppState` instead of `document`; the extension itself uses no DOM API.
