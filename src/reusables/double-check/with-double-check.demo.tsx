import { action, atom, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import { withDoubleCheck } from './with-double-check'

const initFiles = ['plan.pdf', 'photo.jpg', 'notes.txt']

export default defineDemo({
  hint: 'Press Delete once and wait 3 seconds. Then press it twice.',
  usage: `const remove = action((name: string) => {
  files.set((list) => list.filter((file) => file !== name))
}, 'remove').extend(withDoubleCheck({ timeoutMs: 3000 }))

<button onClick={wrap(() => remove.press(name))}>
  {remove.asking()?.[0] === name ? 'Are you sure?' : 'Delete'}
</button>`,
  setup: () => {
    const files = atom(initFiles, 'files')
    const remove = action((name: string) => {
      files.set((list) => list.filter((file) => file !== name))
    }, 'remove').extend(withDoubleCheck({ timeoutMs: 3000 }))

    const Row = reatomComponent(({ name }: { name: string }) => {
      const isAsking = remove.asking()?.[0] === name
      return (
        <li>
          <span style={{ marginRight: 'auto' }}>{name}</span>
          <button
            type="button"
            data-primary={isAsking || undefined}
            aria-label={isAsking ? `Delete ${name}, are you sure?` : undefined}
            onClick={wrap((event) => {
              if (event.detail < 2) remove.press(name)
            })}
            onBlur={wrap(() => remove.cancel())}
            onKeyDown={wrap((event) => {
              if (event.key === 'Escape') remove.cancel()
            })}
          >
            {isAsking ? 'Are you sure?' : 'Delete'}
          </button>
        </li>
      )
    }, 'DoubleCheckRow')

    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <ul className="demo-list">
            {files().map((name) => (
              <Row key={name} name={name} />
            ))}
          </ul>
          <div className="demo-row">
            <button
              type="button"
              disabled={files().length === initFiles.length}
              onClick={wrap(() => files.set(initFiles))}
            >
              Restore files
            </button>
          </div>
          <p className="demo-note">
            Escape or a press on another row also ends the question.
          </p>
        </div>
      ),
      'DoubleCheckView',
    )

    return {
      View,
      trace: [remove.press, remove.asking, remove],
      source: [{ text: 'computed(() => question()', target: remove.asking }],
      time: { with: [remove.press, remove.asking, remove] },
    }
  },
})
