import { action, atom, wrap } from '@reatom/core'
import { reatomFactoryComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import { hotWrap } from '../hot-wrap/hot-wrap'
import { reatomPane, withBinding, withButton } from './index'

export default defineDemo({
  hint: 'Move a slider in the panel. Then press Round: the panel follows the atom.',
  usage: `const pane = reatomPane({ name: 'shape', title: 'Shape' })

const radius = atom(8, 'radius').extend(
  withBinding({ label: 'radius', min: 0, max: 40 }, pane),
)`,
  setup: () => {
    // The panel is created when it connects. It needs its container then.
    const container =
      typeof document === 'undefined'
        ? undefined
        : document.createElement('div')
    const containerRef = (element: HTMLElement | null) => {
      if (container) element?.append(container)
    }

    const pane = reatomPane({ name: 'shape', title: 'Shape', container })

    const radius = atom(8, 'radius').extend(
      withBinding({ label: 'radius', min: 0, max: 40, step: 1 }, pane),
    )
    const color = atom('#3b82f6', 'color').extend(
      withBinding({ label: 'color' }, pane),
    )
    const reset = action(() => {
      radius.set(8)
      color.set('#3b82f6')
    }, 'reset').extend(withButton({ title: 'Reset' }, pane))

    const View = reatomFactoryComponent(() => {
      // The button of the panel exists while its action is connected. A server
      // has no document for the panel.
      if (container) hotWrap(reset)

      return () => {
        // The panel lists the controls in the order of these reads.
        const borderRadius = radius()
        const background = color()

        return (
          <div className="demo-stack">
            <div ref={containerRef} />
            <div className="demo-row">
              <div
                aria-hidden
                style={{
                  background,
                  borderRadius,
                  height: 80,
                  width: 80,
                }}
              />
              <dl className="demo-state">
                <dt>
                  <code>radius()</code>
                </dt>
                <dd>
                  <output>{borderRadius}</output>
                </dd>
                <dt>
                  <code>color()</code>
                </dt>
                <dd>
                  <output>{background}</output>
                </dd>
              </dl>
              <button type="button" onClick={wrap(() => radius.set(40))}>
                Round
              </button>
            </div>
          </div>
        )
      }
    }, 'TweakpaneView')

    return {
      View,
      trace: [radius, color, reset],
      source: [{ text: 'frame.run(target.set, v)', target: radius }],
    }
  },
})
