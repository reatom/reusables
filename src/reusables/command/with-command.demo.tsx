import { wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'
import { defineDemo } from '../../site/demo'
import { editing, toggleGrid, handleKey } from './with-command.example'

export default defineDemo({
  hint: 'Toggle the grid, then lock editing. Both controls use the same command.',
  usage: `const toggleGrid = action(() => grid.set(v => !v), 'toggleGrid').extend(
  withCommand({
    label: () => grid() ? 'Hide grid' : 'Show grid',
    shortcut: () => 'G',
    available: editing,
    checked: grid,
  }),
)`,
  setup: () => {
    const View = reatomComponent(
      () => (
        <div
          className="demo-stack"
          onKeyDown={wrap((event) => {
            if (
              !event.repeat &&
              !event.altKey &&
              !event.ctrlKey &&
              !event.metaKey
            )
              handleKey(event.key.toUpperCase())
          })}
        >
          <div className="demo-row">
            <button
              type="button"
              data-primary
              disabled={!toggleGrid.available()}
              onClick={wrap(() => toggleGrid())}
            >
              {toggleGrid.label()} <kbd>{toggleGrid.shortcut()}</kbd>
            </button>
            <button type="button" onClick={wrap(() => editing.set((v) => !v))}>
              {editing() ? 'Lock editing' : 'Unlock editing'}
            </button>
          </div>
          <label className="demo-row">
            <input
              type="checkbox"
              checked={toggleGrid.checked() === true}
              disabled={!toggleGrid.available()}
              onChange={wrap(() => toggleGrid())}
            />
            Grid
          </label>
          <p className="demo-note">Press G while a control has focus.</p>
        </div>
      ),
      'CommandView',
    )
    return {
      View,
      trace: [
        editing,
        toggleGrid.label,
        toggleGrid.checked,
        toggleGrid.available,
      ],
    }
  },
})
