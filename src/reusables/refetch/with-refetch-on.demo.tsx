import {
  action,
  addCallHook,
  atom,
  computed,
  sleep,
  withAsyncData,
  withCallHook,
  wrap,
  type Action,
} from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import { withRefetchOn, type RefetchSource } from './with-refetch-on'

const DELAY = 1000

export default defineDemo({
  hint: 'Press both buttons within one second: two signals, one refetch.',
  usage: `const onFocus: RefetchSource = (refetch) => {
  const listener = () => refetch(1000)
  window.addEventListener('focus', listener)
  return () => window.removeEventListener('focus', listener)
}

const orders = computed(() => fetchOrders(), 'orders')
  .extend(withAsyncData(), withRefetchOn([onFocus, onMessage]))`,
  setup: () => {
    const signals = atom(0, 'signals')
    const refetches = atom(0, 'refetches')
    const refetchEachSignal = action(() => {}, 'withoutItem.refetch')

    const signal = () => {
      signals.set((count) => count + 1)
      refetchEachSignal()
    }
    const tabFocus = action(signal, 'tab.focus')
    const socketMessage = action(signal, 'socket.message')

    const on =
      (event: Action<[], void>): RefetchSource =>
      (refetch) =>
        addCallHook(event, () => refetch(DELAY))

    // The server is fake: each request finds one more order.
    const serverOrders = atom(12, 'server.orders')
    const request = action(async () => {
      await wrap(sleep(400))
      return serverOrders.set((count) => count + 1)
    }, 'server.request')

    const orders = computed(() => request(), 'orders').extend(
      withAsyncData({ initState: 0 }),
      withRefetchOn([on(tabFocus), on(socketMessage)]),
    )
    orders.retry.extend(withCallHook(() => refetches.set((count) => count + 1)))

    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <div className="demo-row">
            <button type="button" onClick={wrap(() => tabFocus())}>
              Tab gets focus
            </button>
            <button type="button" onClick={wrap(() => socketMessage())}>
              Socket message
            </button>
          </div>
          <dl className="demo-state">
            <dt>Signals</dt>
            <dd>{signals()}</dd>
            <dt>Refetches</dt>
            <dd>{refetches()}</dd>
            <dt>Orders on the server</dt>
            <dd>{orders.ready() ? orders.data() : 'loading'}</dd>
          </dl>
        </div>
      ),
      'RefetchView',
    )

    const Row = reatomComponent(() => {
      orders.data()
      return (
        <div className="demo-row">
          <button type="button" onClick={wrap(() => socketMessage())}>
            Message
          </button>
          <output>
            {signals()} signals, {refetches()} refetches
          </output>
        </div>
      )
    }, 'RefetchRow')

    return {
      View,
      Row,
      trace: [tabFocus, socketMessage, orders.retry, orders.data],
      source: [
        {
          text: 'if (delayMs > 0) await wrap(sleep(delayMs))',
          target: orders.retry,
        },
      ],
      time: {
        with: [tabFocus, socketMessage, orders.retry],
        without: [refetchEachSignal],
      },
    }
  },
})
