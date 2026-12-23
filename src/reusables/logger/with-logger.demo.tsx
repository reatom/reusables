import { action, atom, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import { withLogger, type LogEntry } from './with-logger'

const formatEntry = ({ name, params, result }: LogEntry) =>
  `${name}(${params.map((param) => JSON.stringify(param)).join(', ')}) → ${JSON.stringify(result)}`

const formatTime = (timestamp: number) =>
  new Date(timestamp).toLocaleTimeString('en-GB')

export default defineDemo({
  hint: 'Change the quantity and send the order. Each call adds a line to the log.',
  usage: `const quantity = atom(1, 'quantity').extend(
  withLogger(({ name, params, result }) => send(name, params, result)),
)`,
  setup: () => {
    const log = atom<LogEntry[]>([], 'log')
    const addToLog = (entry: LogEntry) =>
      void log.set((entries) => [entry, ...entries].slice(0, 4))

    const quantity = atom(1, 'quantity').extend(withLogger(addToLog))
    const sendOrder = action(
      (item: string) => ({ item, quantity: quantity() }),
      'sendOrder',
    ).extend(withLogger(addToLog))

    const Quantity = reatomComponent(
      () => (
        <>
          <button
            type="button"
            aria-label="Remove one"
            disabled={quantity() === 1}
            onClick={wrap(() => quantity.set(quantity() - 1))}
          >
            −
          </button>
          <output className="demo-value">{quantity()}</output>
          <button
            type="button"
            data-primary
            aria-label="Add one"
            onClick={wrap(() => quantity.set(quantity() + 1))}
          >
            +
          </button>
        </>
      ),
      'LoggerQuantity',
    )

    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <div className="demo-row">
            <code>quantity</code>
            <Quantity />
            <button type="button" onClick={wrap(() => sendOrder('tea'))}>
              Send order
            </button>
          </div>
          <ol className="demo-list" role="log" aria-label="Log, newest first">
            {log().map((entry, index) => (
              <li key={log().length - index}>
                <time>{formatTime(entry.timestamp)}</time>{' '}
                <code>{formatEntry(entry)}</code>
              </li>
            ))}
          </ol>
          {!log().length && <p className="demo-note">The log is empty.</p>}
        </div>
      ),
      'LoggerView',
    )

    const Row = reatomComponent(() => {
      const [last] = log()
      return (
        <div className="demo-row">
          <Quantity />
          <code>{last ? formatEntry(last) : 'no calls'}</code>
        </div>
      )
    }, 'LoggerRow')

    return {
      View,
      Row,
      trace: [quantity, sendOrder, log],
      source: [{ text: 'logger({', target: log }],
    }
  },
})
