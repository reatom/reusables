import { atom, effect, withConnectHook, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../../site/demo'
import { openDemoFrame } from '../demo-frame'
import type { StorybookApp } from './setup-storybook-url.demo-frame'
import frameScript from './setup-storybook-url.demo-frame.ts?worker&url'

const storyAddress = '/iframe.html?id=users'

export default defineDemo({
  hint: 'Press a path: the frame address stays. Switch the setup off and press again.',
  usage: `const frame = setupStorybookUrl('users/42')

<reatomContext.Provider value={frame}>
  <Story />
</reatomContext.Provider>`,
  setup: () => {
    const isSetup = atom(true, 'isSetup')
    const pathname = atom('/users/42', 'urlAtom.pathname')
    const address = atom(storyAddress, 'location')

    const go = atom<{ to: (path: string) => void } | null>(null, 'go').extend(
      withConnectHook((target) => {
        effect(async () => {
          const withSetup = isSetup()
          target.set(null)
          address.set(storyAddress)
          const app = await wrap(
            openDemoFrame<StorybookApp>(frameScript, storyAddress),
          )
          app.watchAddress(wrap((next) => void address.set(next)))
          const to = app.start(
            '/users/42',
            withSetup,
            wrap((next) => void pathname.set(next)),
          )
          target.set({ to })
        }, 'frame')
      }),
    )

    const View = reatomComponent(() => {
      const opened = go()
      return (
        <div className="demo-stack">
          <label className="demo-row">
            <input
              type="checkbox"
              role="switch"
              checked={isSetup()}
              onChange={wrap((event) =>
                isSetup.set(event.currentTarget.checked),
              )}
            />
            <code>setupStorybookUrl()</code>
          </label>
          <div className="demo-row" role="group" aria-label="urlAtom.go">
            <code>urlAtom.go</code>
            {['/users/7', '/settings'].map((path) => (
              <button
                key={path}
                type="button"
                data-primary
                disabled={!opened}
                onClick={wrap(() => opened?.to(path))}
              >
                {path}
              </button>
            ))}
          </div>
          <dl className="demo-state">
            <dt>
              <code>urlAtom().pathname</code>
            </dt>
            <dd>
              <output>{pathname()}</output>
            </dd>
            <dt>Frame address (fake)</dt>
            <dd>
              <output>{address()}</output>
            </dd>
          </dl>
        </div>
      )
    }, 'StorybookUrlView')

    return {
      View,
      trace: [pathname, address],
      source: [
        {
          text: "window.history.replaceState({}, '', originalHref)",
          target: address,
        },
      ],
    }
  },
})
