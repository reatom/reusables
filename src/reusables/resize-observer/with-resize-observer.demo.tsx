import { atom, computed, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import { withResizeObserver } from './with-resize-observer'

export default defineDemo({
  hint: 'Move the slider. The numbers come from the box, not from the slider.',
  usage: `const box = atom<HTMLElement | null>(null, 'box').extend(
  withResizeObserver(),
)

box.sizeEntry()?.contentRect.width`,
  setup: () => {
    const slider = atom(60, 'slider')
    const box = atom<HTMLElement | null>(null, 'box').extend(
      withResizeObserver(),
    )
    const size = computed(() => {
      const rect = box.sizeEntry()?.contentRect
      return rect && `${Math.round(rect.width)} × ${Math.round(rect.height)}`
    }, 'size')

    // One function for all renders: React calls a new `ref` again.
    const boxRef = wrap((element: HTMLElement | null) => void box.set(element))

    const Slider = reatomComponent(
      () => (
        <input
          type="range"
          aria-label="Box width, percent"
          min={35}
          max={100}
          value={slider()}
          style={{ flex: 1, minWidth: 0 }}
          onChange={wrap((event) =>
            slider.set(event.currentTarget.valueAsNumber),
          )}
        />
      ),
      'ResizeObserverSlider',
    )

    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <div className="demo-row">
            <span>Box width</span>
            <Slider />
          </div>
          <div
            ref={boxRef}
            style={{
              border: '1px solid',
              borderRadius: 6,
              boxSizing: 'border-box',
              padding: 10,
              width: `${slider()}%`,
            }}
          >
            The text wraps when the box is narrow, and the box gets higher.
          </div>
          <dl className="demo-state">
            <dt>
              <code>contentRect</code>
            </dt>
            <dd>
              <output>{size()}</output>
            </dd>
          </dl>
        </div>
      ),
      'ResizeObserverView',
    )

    const Row = reatomComponent(
      () => (
        <div className="demo-row">
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              ref={boxRef}
              style={{ display: 'flex', width: `${slider()}%` }}
            >
              <Slider />
            </div>
          </div>
          <output>{size()}</output>
        </div>
      ),
      'ResizeObserverRow',
    )

    return {
      View,
      Row,
      trace: [slider, box.sizeEntry, size],
      source: [
        {
          text: 'set(entries.find((entry) => entry.target === node))',
          target: box.sizeEntry,
        },
      ],
    }
  },
})
