import { atom, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'
import { defineDemo } from '../../site/demo'
import { reatomRowsByKey } from './reatom-rows-by-key'

export default defineDemo({
  hint: 'Type a note. Refresh stock and reverse the list. The note stays with the fruit.',
  usage: `const rows = reatomRowsByKey(
  stock,
  item => item.fruit,
  (fruit, current) => ({
    fruit, current, note: atom('', fruit + '.note'),
  }),
)`,
  setup() {
    const stock = atom(
      [
        { fruit: 'Pear', count: 12 },
        { fruit: 'Plum', count: 7 },
      ],
      'stock',
    )
    const rows = reatomRowsByKey(
      stock,
      (item) => item.fruit,
      (fruit, current) => ({
        fruit,
        current,
        note: atom('', fruit + '.note'),
      }),
      'rows',
    )
    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          {rows().map(({ fruit, current, note }) => (
            <label key={fruit} className="demo-row">
              <span>
                {fruit} · {current()?.count}
              </span>
              <input
                aria-label={fruit + ' note'}
                placeholder="Note"
                value={note()}
                onChange={wrap((event) => note.set(event.currentTarget.value))}
              />
            </label>
          ))}
          <div className="demo-row">
            <button
              type="button"
              data-primary
              onClick={wrap(() =>
                stock.set((list) =>
                  list.map((item) => ({ ...item, count: item.count + 1 })),
                ),
              )}
            >
              Refresh stock
            </button>
            <button
              type="button"
              onClick={wrap(() => stock.set((list) => [...list].reverse()))}
            >
              Reverse
            </button>
          </div>
        </div>
      ),
      'Stock',
    )
    return { View, trace: [stock, rows] }
  },
})
