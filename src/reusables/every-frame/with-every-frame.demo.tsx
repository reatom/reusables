import { atom, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'
import { defineDemo } from '../../site/demo'
import { withEveryFrame } from './with-every-frame'

export default defineDemo({
  hint: 'Mount the counter to start counting frames. Remove it to stop the loop.',
  usage: `const counter = atom<HTMLOutputElement | null>(null, 'counter').extend(
  withEveryFrame(node => {
    node.value = String(Number(node.value) + 1)
  }),
)`,
  setup: () => {
    const mounted = atom(false, 'mounted')
    const counter = atom<HTMLOutputElement | null>(null, 'counter').extend(
      withEveryFrame((node) => {
        node.value = String(Number(node.value) + 1)
      }),
    )
    const attach = wrap((node: HTMLOutputElement | null) => {
      counter.set(node)
    })
    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <div className="demo-row">
            <button
              type="button"
              data-primary
              onClick={wrap(() => mounted.set((v) => !v))}
            >
              {mounted() ? 'Remove counter' : 'Mount counter'}
            </button>
          </div>
          <div className="demo-row">
            Frames{' '}
            {mounted() ? (
              <output aria-live="off" className="demo-value" ref={attach}>
                0
              </output>
            ) : (
              <span>Stopped</span>
            )}
          </div>
        </div>
      ),
      'FrameView',
    )
    return { View, trace: [mounted] }
  },
})
