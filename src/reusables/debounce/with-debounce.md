# withDebounce

Extension for an async action: delays the call until the calls stop, and never loses the last one.

## `withDebounce(delayMs?)`

Put it after `withAsync`. The action itself does not change. Call `schedule` where you want the delay.

### Parameters

| Parameter | Type     | Default | Description                                          |
| --------- | -------- | ------- | ---------------------------------------------------- |
| `delayMs` | `number` | `300`   | Time without a new `schedule` before the call, in ms |

### Returns

Extension that adds:

| Property      | Type                                        | Description                                                            |
| ------------- | ------------------------------------------- | ---------------------------------------------------------------------- |
| `schedule`    | `Action<Params, void>`                      | Calls the action after the delay. A new `schedule` restarts the delay. |
| `flush`       | `Action<[], Promise<Payload \| undefined>>` | Makes the scheduled call now and returns the promise of the last call  |
| `cancel`      | `Action<[], void>`                          | Drops the scheduled call. A call that runs goes on.                    |
| `isScheduled` | `Computed<boolean>`                         | `true` while a call waits                                              |

### Example

```ts
import { action, withAsync, wrap } from '@reatom/core'
import { withDebounce } from '#reatom/extension/with-debounce'

const saveNote = action(async (text: string) => {
  await wrap(api.saveNote(text))
}, 'saveNote').extend(withAsync(), withDebounce(500))

textarea.oninput = wrap(() => saveNote.schedule(textarea.value))
textarea.onblur = wrap(() => saveNote.flush())

saveNote.isScheduled() || saveNote.pending() > 0 // not saved yet
saveNote.error() // why the last save failed
```

Call `schedule` in the event or action that makes the edit. A `withChangeHook`
runs later in the tick, so a `flush` right after the edit would miss it.

### One call at a time

- A scheduled call waits until no call of the action runs. It then uses the
  newest params, so an old save cannot end after a newer one.
- `flush` waits too. If no call runs, the action starts in the same tick.
- A `schedule` while `flush` waits replaces the call and starts a new delay. The
  promise of that `flush` then follows the newer call. After a `cancel` it follows
  the call that runs.
- With nothing scheduled, `flush` returns the promise of the last call. So
  `await wrap(saveNote.flush())` throws when the last save failed. It resolves
  to `undefined` when there was no call.
- A direct call, `saveNote(text)`, starts at once, also while another one runs.
  It is newer than the scheduled call and replaces it.

### When the page is left

- The scheduled call is made also when the component or route that scheduled it
  is gone. The call that runs is not aborted. Use `cancel` to drop the call.
- Timers stop when the tab closes. Call `flush` before that, with a request that
  lives longer than the page:

```ts
import { onEvent } from '@reatom/core'

onEvent(document, 'visibilitychange', () => {
  if (document.visibilityState === 'hidden') saveNote.flush()
})
// and in the action: fetch(url, { method: 'PUT', body, keepalive: true })
```

If a save still runs at that moment, `flush` waits for it, and the browser can
close the page first.

### Notes

- A failed call is not made again. `error()` has the reason, and the next call
  clears it.
- For search or other reads, use `await wrap(sleep(300))` in an async computed
  with `withAsyncData`: there the old request can be aborted.
