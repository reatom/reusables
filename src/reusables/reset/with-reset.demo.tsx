import { atom, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import { withReset } from './with-reset'

export default defineDemo({
  hint: 'Press + a few times, then press Reset: the zoom is 100% again.',
  usage: `const zoom = atom(100, 'zoom').extend(withReset(100))

zoom.set(150)
zoom.reset() // 100`,
  setup: () => {
    const zoom = atom(100, 'zoom').extend(withReset(100))

    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <div className="demo-row">
            <code>zoom</code>
            <button
              type="button"
              aria-label="Zoom out"
              onClick={wrap(() =>
                zoom.set((percent) => Math.max(25, percent - 25)),
              )}
            >
              −
            </button>
            <output className="demo-value">{zoom()}%</output>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={wrap(() => zoom.set((percent) => percent + 25))}
            >
              +
            </button>
          </div>
          <div className="demo-row">
            <button
              type="button"
              data-primary
              onClick={wrap(() => zoom.reset())}
            >
              Reset
            </button>
            <span className="demo-note">Initial value: 100%</span>
          </div>
        </div>
      ),
      'ResetView',
    )

    const Row = reatomComponent(
      () => (
        <div className="demo-row">
          <button
            type="button"
            aria-label="Zoom in"
            onClick={wrap(() => zoom.set((percent) => percent + 25))}
          >
            +
          </button>
          <button type="button" onClick={wrap(() => zoom.reset())}>
            Reset
          </button>
          <output>{zoom()}%</output>
        </div>
      ),
      'ResetRow',
    )

    return {
      View,
      Row,
      trace: [zoom, zoom.reset],
      source: [{ text: 'target.set(initialValue)', target: zoom.reset }],
    }
  },
})
