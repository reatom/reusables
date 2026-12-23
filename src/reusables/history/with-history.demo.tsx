import { atom, effect, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import { withHistory } from './with-history'

export default defineDemo({
  hint: 'Press + a few times, then switch the connection off and press + again.',
  usage: `const counter = atom(0, 'counter').extend(withHistory(3))

counter.history.subscribe(([current, ...past]) => render(current, past))`,
  setup: () => {
    const counter = atom(0, 'counter').extend(withHistory(3))
    const connected = atom(true, 'connected')

    // Not read in the view: the item records only while something is connected.
    const shown = atom<number[]>([], 'shown')
    effect(() => {
      if (connected()) shown.set(counter.history())
    }, 'connection')

    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <div className="demo-row">
            <code>counter</code>
            <button
              type="button"
              aria-label="Subtract one"
              onClick={wrap(() => counter.set((value) => value - 1))}
            >
              −
            </button>
            <output className="demo-value">{counter()}</output>
            <button
              type="button"
              aria-label="Add one"
              data-primary
              onClick={wrap(() => counter.set((value) => value + 1))}
            >
              +
            </button>
          </div>
          <label className="demo-row">
            <code>counter.history</code>
            <input
              type="checkbox"
              role="switch"
              checked={connected()}
              onChange={wrap((event) =>
                connected.set(event.currentTarget.checked),
              )}
            />
            connected
          </label>
          <ol className="demo-chain" data-off={!connected() || undefined}>
            {shown().map((value, index) => (
              <li key={index} data-current={index === 0 || undefined}>
                <b>{value}</b>
                <span>{index === 0 ? 'current' : `${index} back`}</span>
              </li>
            ))}
          </ol>
        </div>
      ),
      'HistoryView',
    )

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
          <output>[{shown().join(', ')}]</output>
        </div>
      ),
      'HistoryRow',
    )

    return {
      View,
      Row,
      trace: [counter, counter.history],
      source: [
        {
          text: '[target(), ...(state || []).slice(0, length)]',
          target: counter.history,
        },
      ],
    }
  },
})
