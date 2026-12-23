import {
  abortVar,
  action,
  atom,
  computed,
  noop,
  reatomEnum,
  withAsyncData,
  withDisconnectHook,
  wrap,
} from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import {
  createFetchAbortProbe,
  expectFetchAbortOnNavigation,
} from './fetch-abort-probe'

const ordersUrl = '/api/orders'

/** Answers `ordersUrl` never, and leaves all other requests alone. */
const installSlowServer = () => {
  const pageFetch = window.fetch
  window.fetch = (input, init) =>
    input === ordersUrl
      ? new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(init.signal?.reason),
          )
        })
      : pageFetch.call(window, input, init)
  return () => {
    window.fetch = pageFetch
  }
}

export default defineDemo({
  hint: 'Open the page, then leave it. Try again without the signal: the test fails.',
  usage: `const probe = createFetchAbortProbe('/api/orders')
probe.install()

ordersRoute.go()
await expectFetchAbortOnNavigation(probe, async () => homeRoute.go())

probe.restore()`,
  setup: () => {
    const probe = createFetchAbortProbe(ordersUrl, 'orders')
    const hasSignal = atom(true, 'hasSignal')
    const request = reatomEnum(['not sent', 'pending', 'aborted'], 'request')
    const result = atom<{ error?: string } | null>(null, 'result')

    let restore = noop
    const page = reatomEnum(['home', 'orders'], 'page').extend(
      withDisconnectHook((target) => {
        restore()
        target.reset()
      }),
    )

    const orders = computed(async () => {
      if (page() !== 'orders') return
      const signal = hasSignal() ? abortVar.get()?.signal : undefined
      await wrap(fetch(ordersUrl, { signal }))
    }, 'orders').extend(withAsyncData())

    const openPage = action(() => {
      const stopServer = installSlowServer()
      probe.install()
      restore = () => {
        probe.restore()
        stopServer()
        restore = noop
      }
      result.set(null)
      request.set('not sent')
      probe.waitForStart().then(wrap(() => void request.set('pending')))
      probe.waitForAbort().then(wrap(() => void request.set('aborted')))
      page.set('orders')
    }, 'openPage')

    const leavePage = action(async () => {
      try {
        await wrap(
          expectFetchAbortOnNavigation(
            probe,
            wrap(async () => void page.set('home')),
            { timeoutMs: 500 },
          ),
        )
        result.set({})
      } catch (error) {
        result.set({ error: (error as Error).message })
      }
      restore()
    }, 'leavePage')

    const Navigation = reatomComponent(() => {
      orders()
      return page() === 'home' ? (
        <button type="button" data-primary onClick={wrap(() => openPage())}>
          Open the page
        </button>
      ) : (
        <button type="button" data-primary onClick={wrap(() => leavePage())}>
          Leave the page
        </button>
      )
    }, 'FetchAbortNavigation')

    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <div className="demo-row">
            <Navigation />
            <label>
              <input
                type="checkbox"
                role="switch"
                disabled={page() === 'orders'}
                checked={hasSignal()}
                onChange={wrap((event) =>
                  hasSignal.set(event.currentTarget.checked),
                )}
              />{' '}
              pass the signal
            </label>
          </div>
          <dl className="demo-state">
            <dt>
              <code>GET {ordersUrl}</code> (fake)
            </dt>
            <dd>
              <output>{request()}</output>
            </dd>
            <dt>Test</dt>
            <dd>
              <output>
                {result() ? (result()?.error ? 'failed' : 'passed') : 'not run'}
              </output>
            </dd>
          </dl>
          {result()?.error && (
            <p className="demo-error" role="alert">
              {result()?.error}
            </p>
          )}
        </div>
      ),
      'FetchAbortView',
    )

    const Row = reatomComponent(
      () => (
        <div className="demo-row">
          <Navigation />
          <output>request: {request()}</output>
        </div>
      ),
      'FetchAbortRow',
    )

    return {
      View,
      Row,
      trace: [page, request, result],
      source: [
        {
          text: "else signal.addEventListener('abort', aborted.resolve, { once: true })",
          target: request,
        },
      ],
    }
  },
})
