import { atom, reatomLens, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import { withUndo } from './with-undo'

export default defineDemo({
  hint: 'Change the text and the box, then press undo until the first note is back.',
  usage: `const note = atom({ text: 'Buy milk', done: false }, 'note').extend(
  withUndo({ groupMs: 500 }),
)
const text = reatomLens(note, 'text')
const done = reatomLens(note, 'done')

note.undo()
note.redo()`,
  setup: () => {
    const note = atom({ text: 'Buy milk', done: false }, 'note').extend(
      withUndo({ groupMs: 500 }),
    )
    const text = reatomLens(note, 'text')
    const done = reatomLens(note, 'done')

    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <label className="demo-field">
            Note
            <input
              value={text()}
              onChange={wrap((event) => text.set(event.currentTarget.value))}
            />
          </label>
          <label className="demo-row">
            <input
              type="checkbox"
              checked={done()}
              onChange={wrap((event) => done.set(event.currentTarget.checked))}
            />
            done
          </label>
          <div className="demo-row">
            <button
              type="button"
              data-primary
              disabled={!note.canUndo()}
              onClick={wrap(() => note.undo())}
            >
              Undo
            </button>
            <button
              type="button"
              disabled={!note.canRedo()}
              onClick={wrap(() => note.redo())}
            >
              Redo
            </button>
          </div>
          <p className="demo-note">
            Letters typed with less than 500 ms between them are one step.
          </p>
        </div>
      ),
      'UndoView',
    )

    const counter = atom(0, 'counter').extend(withUndo())

    const Row = reatomComponent(
      () => (
        <div className="demo-row">
          <button
            type="button"
            aria-label="Add one"
            onClick={wrap(() => counter.set((value) => value + 1))}
          >
            +
          </button>
          <output>{counter()}</output>
          <button
            type="button"
            disabled={!counter.canUndo()}
            onClick={wrap(() => counter.undo())}
          >
            Undo
          </button>
        </div>
      ),
      'UndoRow',
    )

    return {
      View,
      Row,
      trace: [note, note.undo, note.redo],
      source: [
        { text: 'history().past.length > 0', target: note.canUndo },
        { text: 'history().future.length > 0', target: note.canRedo },
      ],
    }
  },
})
