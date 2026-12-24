import { atom, withConnectHook, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../../site/demo'
import { openDemoFrame } from '../demo-frame'
import type { HashApp } from './setup-hash-url.demo-frame'
import frameScript from './setup-hash-url.demo-frame.ts?worker&url'

export default defineDemo({
  hint: 'Press a path and look at the address. Then change the address.',
  usage: `setupHashUrl()

urlAtom.go('/users/42') // the address is now #/users/42`,
  setup: () => {
    const pathname = atom('/users/42', 'urlAtom.pathname')
    const hash = atom('#/users/42', 'location.hash')

    const app = atom<HashApp | null>(null, 'app').extend(
      withConnectHook(async (target) => {
        const opened = await wrap(
          openDemoFrame<HashApp>(frameScript, `/${hash()}`),
        )
        opened.subscribe(
          wrap((nextPathname, nextHash) => {
            pathname.set(nextPathname)
            hash.set(nextHash)
          }),
        )
        target.set(opened)
        return () => target.set(null)
      }),
    )

    const View = reatomComponent(() => {
      const opened = app()
      return (
        <div className="demo-stack">
          <label className="demo-field">
            Address (fake)
            <input
              type="text"
              inputMode="url"
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              disabled={!opened}
              value={hash()}
              onChange={wrap((event) => {
                hash.set(`#${event.currentTarget.value.replace(/^#/, '')}`)
                opened?.type(hash())
              })}
            />
          </label>
          <dl className="demo-state">
            <dt>
              <code>urlAtom().pathname</code>
            </dt>
            <dd>
              <output>{pathname()}</output>
            </dd>
          </dl>
          <div className="demo-row" role="group" aria-label="urlAtom.go">
            <code>urlAtom.go</code>
            {['/users/7', '/settings'].map((path) => (
              <button
                key={path}
                type="button"
                data-primary
                disabled={!opened}
                onClick={wrap(() => opened?.go(path))}
              >
                {path}
              </button>
            ))}
            <button
              type="button"
              disabled={!opened}
              onClick={wrap(() => opened?.back())}
            >
              Back
            </button>
          </div>
        </div>
      )
    }, 'HashUrlView')

    return {
      View,
      trace: [pathname, hash],
      source: [
        { text: "history.pushState({}, '', pathToHash(path))", target: hash },
        {
          text: "onEvent(window, 'hashchange', () => urlAtom.syncFromSource(hashToUrl(), true))",
          target: pathname,
        },
      ],
    }
  },
})
