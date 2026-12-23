import { action, atom, withConnectHook, wrap } from '@reatom/core'
import { reatomComponent, reatomFactoryComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import { hotWrap } from './hot-wrap'

export default defineDemo({
  hint: 'Mount the buttons. Only the hotWrap button starts the timer of its action.',
  usage: `const Refresh = reatomFactoryComponent(() => {
  const onClick = hotWrap(refresh)

  return () => <button onClick={onClick}>Refresh</button>
}, 'Refresh')`,
  setup: () => {
    /** An action that calls itself each second while something is connected. */
    const reatomRefresh = (name: string) => {
      const count = atom(0, `${name}.count`)
      const isConnected = atom(false, `${name}.isConnected`)
      const refresh = action(
        () => count.set((value) => value + 1),
        name,
      ).extend(
        withConnectHook((target) => {
          isConnected.set(true)
          const timer = setInterval(
            wrap(() => void target()),
            1000,
          )
          return () => {
            clearInterval(timer)
            isConnected.set(false)
          }
        }),
      )
      return Object.assign(refresh, { count, isConnected })
    }

    const isMounted = atom(false, 'isMounted')
    const hot = reatomRefresh('refreshHot')
    const plain = reatomRefresh('refreshPlain')

    const HotButton = reatomFactoryComponent(() => {
      const onClick = hotWrap(hot)
      return () => (
        <button
          type="button"
          data-primary
          aria-label="Refresh, hotWrap"
          onClick={onClick}
        >
          Refresh
        </button>
      )
    }, 'HotButton')

    const PlainButton = reatomFactoryComponent(() => {
      const onClick = wrap(plain)
      return () => (
        <button type="button" aria-label="Refresh, wrap" onClick={onClick}>
          Refresh
        </button>
      )
    }, 'PlainButton')

    const Mount = reatomComponent(
      () => (
        <input
          type="checkbox"
          role="switch"
          aria-label="Mounted"
          checked={isMounted()}
          onChange={wrap((event) => isMounted.set(event.currentTarget.checked))}
        />
      ),
      'HotWrapMount',
    )

    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <label className="demo-row">
            <Mount />
            mounted
          </label>
          <dl className="demo-state">
            <dt>
              <code>hotWrap(refresh)</code>
            </dt>
            <dd>
              <output>
                calls: {hot.count()}, timer {hot.isConnected() ? 'on' : 'off'}
              </output>
            </dd>
            <dt>
              <code>wrap(refresh)</code>
            </dt>
            <dd>
              <output>
                calls: {plain.count()}, timer{' '}
                {plain.isConnected() ? 'on' : 'off'}
              </output>
            </dd>
          </dl>
          {isMounted() && (
            <div className="demo-row">
              <code>hotWrap</code>
              <HotButton />
              <code>wrap</code>
              <PlainButton />
            </div>
          )}
        </div>
      ),
      'HotWrapView',
    )

    const Row = reatomComponent(
      () => (
        <div className="demo-row">
          <Mount />
          {isMounted() && <HotButton />}
          <output>
            calls: {hot.count()}, timer {hot.isConnected() ? 'on' : 'off'}
          </output>
        </div>
      ),
      'HotWrapRow',
    )

    return {
      View,
      Row,
      trace: [isMounted, hot.isConnected, hot, plain],
    }
  },
})
