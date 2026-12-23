# withUndo

Atom extension that adds undo and redo.

## `withUndo(options?)`

Each change of the atom is a step. `undo` goes one step back and `redo` goes one step forward again.

### Parameters

| Parameter         | Type     | Default | Description                                                                   |
| ----------------- | -------- | ------- | ----------------------------------------------------------------------------- |
| `options.limit`   | `number` | `100`   | How many steps to keep, 1 or more. The oldest step is dropped first.          |
| `options.groupMs` | `number` | `0`     | An edit that comes sooner than this after the last one joins its step, in ms. |

### Returns

Extension that adds:

| Property       | Type                | Description                                       |
| -------------- | ------------------- | ------------------------------------------------- |
| `undo`         | `Action<[], State>` | Goes one step back and returns the value          |
| `redo`         | `Action<[], State>` | Goes one step forward again and returns the value |
| `canUndo`      | `Computed<boolean>` | `false` when `undo` does nothing                  |
| `canRedo`      | `Computed<boolean>` | `false` when `redo` does nothing                  |
| `clearHistory` | `Action<[], void>`  | Forgets all steps and keeps the current value     |

### Example

```ts
import { atom } from '@reatom/core'
import { withUndo } from '#reatom/extension/with-undo'

const text = atom('', 'text').extend(withUndo({ groupMs: 500 }))

text.set('H')
text.set('Hello') // less than 500 ms later: the same step

text.undo() // ''
text.redo() // 'Hello'
```

### What one step is

- All `set` calls of one tick are one step, so an action that calls `set` three
  times needs one `undo`. An `await` between two calls makes two steps.
- With `groupMs`, edits join until there is a pause of that length. Use it for
  typing and dragging. Without a pause, a long edit stays one step.
- A step that ends at its first value is removed, and the steps are as they were
  before it, with the oldest step and the redo steps.
- Setting the same value again is not a step and keeps the redo steps.
- A new edit after an `undo` removes the redo steps.

### What is recorded

- Every `set` counts, with or without a subscription: also a `reset` from
  outside, or a value from the server. Call `clearHistory` after you load a
  document, or `undo` goes back to the time before the load.
- The first value is not a step. A value that `withComputed` derives is not one
  either.
- Values are compared with `Object.is` and kept as they are. Set a new object
  for each change: a change inside the old object, or of an atom inside it, is
  not seen.
- A change hook that corrects the value stays in the step of the edit. A hook
  that also changes an undone value makes a new step, and the redo steps are
  gone.

### Several values, one undo

Keep the values that belong together in one atom. `reatomLens` gives each of
them its own atom, and all edits go to the same steps:

```ts
import { atom, reatomLens } from '@reatom/core'

const shape = atom({ x: 0, color: 'red' }, 'shape').extend(withUndo())
const x = reatomLens(shape, 'x')
const color = reatomLens(shape, 'color')

x.set(10)
color.set('blue')
shape.undo() // { x: 0, color: 'red' }: both were set in one tick
```

Atoms that are already separate cannot share steps.
