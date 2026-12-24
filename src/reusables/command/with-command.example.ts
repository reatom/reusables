import { action, atom } from '@reatom/core'
import { withCommand } from './with-command'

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
