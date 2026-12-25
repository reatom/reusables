# withDoubleCheck

Extension for an action that must not run by accident. The first press asks, the second one calls the action, and the question goes away after a timeout.

## `withDoubleCheck(options?)`

The action itself does not change. Call `press` in the button.

### Parameters

| Parameter           | Type     | Default | Description                                                              |
| ------------------- | -------- | ------- | ------------------------------------------------------------------------ |
| `options.timeoutMs` | `number` | `5000`  | How long the question stays, in ms. `Infinity` keeps it until an answer. |

### Returns

Extension that adds:

| Property | Type                                   | Description                                                                 |
| -------- | -------------------------------------- | --------------------------------------------------------------------------- |
| `press`  | `Action<Params, Payload \| undefined>` | Asks, or calls the action when it already asks for the same params          |
| `asking` | `Computed<null \| Params>`             | The params that wait for the second press, `null` when there is no question |
| `cancel` | `Action<[], void>`                     | Stops asking without a call                                                 |

### Example

```tsx
import { action, atom, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'
import { withDoubleCheck } from '#reatom/extension/with-double-check'

const files = atom(['plan.pdf', 'photo.jpg'], 'files')

const removeFile = action((name: string) => {
  files.set((list) => list.filter((file) => file !== name))
}, 'removeFile').extend(withDoubleCheck({ timeoutMs: 4000 }))

const RemoveButton = reatomComponent(
  ({ name }: { name: string }) => (
    <button
      onClick={wrap((event) => {
        if (event.detail < 2) removeFile.press(name)
      })}
      onBlur={wrap(() => removeFile.cancel())}
      onKeyDown={wrap((event) => {
        if (event.key === 'Escape') removeFile.cancel()
      })}
    >
      {removeFile.asking()?.[0] === name ? 'Are you sure?' : 'Delete'}
    </button>
  ),
  'RemoveButton',
)
```

### One question at a time

- The question belongs to the params. A press with other params asks again for
  those, so a click on the next row never deletes it. Params are compared with
  `isShallowEqual`: pass an id, not a new object.
- Do not pass the action as the handler, `onClick={wrap(removeFile.press)}`. The
  event would be a param, and each event is new, so it would ask forever.
- An action without params asks with an empty array: `reset.asking() !== null`.

### Notes

- A fast double click is two presses. `event.detail` counts them: with
  `event.detail < 2` the second one is not an answer. It is `0` for the keyboard.
- Safari does not focus a button on a click, so `onBlur` is not enough there. The
  timeout ends the question in any case.
- Give people time to read the question and to reach the button again with a
  keyboard or a switch device. Do not go much below the default.
- A direct call, `removeFile(name)`, does not ask.
- To let people take a change back after it, use `withUndoableCommit`.
