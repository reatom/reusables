# withCommand

Give an action a reactive label, shortcut and availability for menus and command palettes.

## `withCommand(options)`

### Parameters

Pass functions or atoms. Reatom tracks the values they read.

| Option      | Default  | Description                                            |
| ----------- | -------- | ------------------------------------------------------ |
| `label`     | Required | Command text.                                          |
| `shortcut`  | `null`   | Key label, or `null` if unassigned.                    |
| `available` | `true`   | Whether the control can run the command.               |
| `checked`   | `null`   | Toggle state. Omit for a command without a check mark. |

### Returns

An extension for an action with no arguments. It adds `.label()`, `.shortcut()`, `.available()` and `.checked()` as computed values. The action keeps its return type.

### Example

```ts
import { action, atom } from '@reatom/core'
import { withCommand } from '#reatom/extension/with-command'

export const editing = atom(true, 'editing')
export const grid = atom(false, 'grid')
export const toggleGrid = action(
  () => grid.set((value) => !value),
  'toggleGrid',
).extend(
  withCommand({
    label: () => (grid() ? 'Hide grid' : 'Show grid'),
    shortcut: () => 'G',
    available: editing,
    checked: grid,
  }),
)

export function handleKey(key: string) {
  if (toggleGrid.available() && key === toggleGrid.shortcut()) toggleGrid()
}
```

### Notes

The host binds the shortcut and checks availability before it calls the action. The extension adds no event listeners. Direct calls still run the action.
