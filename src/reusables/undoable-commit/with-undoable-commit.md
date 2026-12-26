# withUndoableCommit

Extension for an async action: shows the change at once, waits for an undo, and only then sends the request. An undo needs no second request, because the first one was never made.

## `withUndoableCommit(options?)`

Put it after `withAsync`. The action itself does not change. Call `stage` where you want the undo.

### Parameters

| Parameter             | Type      | Default | Description                                                             |
| --------------------- | --------- | ------- | ----------------------------------------------------------------------- |
| `options.delayMs`     | `number`  | `5000`  | How long a step waits for an undo, in ms. `Infinity` waits for `commit` |
| `options.warnOnClose` | `boolean` | `true`  | Ask before the tab closes while a step is not saved yet                 |

### Returns

Extension that adds:

| Property  | Type                             | Description                                                                       |
| --------- | -------------------------------- | --------------------------------------------------------------------------------- |
| `stage`   | `Action<Params, UndoableStep>`   | Adds a step. The action is called after the delay.                                |
| `undo`    | `Action<[id?: number], boolean>` | Drops a waiting step, the newest one without an `id`. `false` when there is none. |
| `commit`  | `Action<[id?: number], void>`    | Calls the action now for one waiting step, or for all of them without an `id`     |
| `staged`  | `Computed<UndoableStep[]>`       | Steps that wait or run, oldest first. Compute the screen from these.              |
| `waiting` | `Computed<UndoableStep[]>`       | Steps that can be undone, oldest first. Show an undo message for each.            |

A step is `{ id, params, isSent }`.

### Example

```ts
import { action, atom, computed, withAsync, wrap } from '@reatom/core'
import { withUndoableCommit } from '#reatom/extension/with-undoable-commit'

const mails = atom<Mail[]>([], 'mails')

const archive = action(async (id: string) => {
  await wrap(api.archive(id))
  mails.set((list) => list.filter((mail) => mail.id !== id))
}, 'archive').extend(withAsync(), withUndoableCommit())

const inbox = computed(() => {
  const hidden = archive.staged().map(({ params: [id] }) => id)
  return mails().filter((mail) => !hidden.includes(mail.id))
}, 'inbox')

archive.stage('mail-1') // gone from the inbox, no request
archive.undo() // back in the inbox, still no request
```

### The data does not change before the request

`stage` does not write to your atoms. The screen is a computed of the data and
the staged steps, so nothing needs a snapshot or a rollback:

- Steps can be undone in any order.
- New data that arrives during the wait stays, and the step still applies to it.
- After a failed request the step goes away and the item is back.

Change the data in the action, before it returns. If the step goes away first,
the old item shows for a moment.

### When the page is left

- A step is saved also when the component or route that staged it is gone.
- When the tab closes, a waiting step is lost. By default the browser asks the
  user first, as long as a step waits or its request runs. Browsers ask only
  after the user did something on the page, and phones often do not ask.
- To save without a question, set `warnOnClose: false` and send the steps when
  the tab is hidden. Then a switch to another tab ends the time for an undo:

```ts
import { onEvent } from '@reatom/core'

onEvent(document, 'visibilitychange', () => {
  if (document.visibilityState === 'hidden') archive.commit()
})
// and in the action: fetch(url, { method: 'POST', keepalive: true })
```

### Notes

- Each step is its own call, and calls can run at the same time. Do not add
  `withAbort()` to the action: a new call would abort the one before it.
- `error()` has the reason of the last failed call until the next call. To tell
  which step failed, hook `onReject`: its payload has `error` and `params`.
- A direct call, `archive(id)`, starts at once and is not a step.
- Some people need more time than the message gives. Keep another way back, such
  as an archive page, or a longer `delayMs`.
- The undoable mode of react-admin works on the same idea.
- For a change that has no way back and needs a question first, use
  `withDoubleCheck`. For undo of local edits, use `withUndo`.
