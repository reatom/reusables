import { action, atom, sleep, withAsync, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import { withDebounce } from './with-debounce'

export default defineDemo({
  hint: 'Type a few letters without a pause. All of them go to the server in one save.',
  usage: `const save = action(async (text: string) => {
  await wrap(sendToServer(text))
}, 'save').extend(withAsync(), withDebounce(1000))

<input onChange={wrap((event) => save.schedule(event.currentTarget.value))} />
<button onClick={wrap(() => save.flush())}>Save now</button>`,
  setup: () => {
    const text = atom('', 'text')
    const server = atom<string[]>([], 'server')

    const save = action(async (value: string) => {
      await wrap(sleep(600))
      server.set((saves) => [value, ...saves].slice(0, 3))
    }, 'save').extend(withAsync(), withDebounce(1000))

    const getState = () => {
      if (save.pending() > 0) return 'saving'
      return save.isScheduled() ? 'scheduled' : 'idle'
    }

    const onChange = wrap((event: { currentTarget: HTMLInputElement }) => {
      text.set(event.currentTarget.value)
      save.schedule(event.currentTarget.value)
    })

    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <label className="demo-field">
            Note
            <input value={text()} placeholder="Type here" onChange={onChange} />
          </label>
          <div className="demo-row">
            <button
              type="button"
              data-primary
              disabled={!save.isScheduled()}
              onClick={wrap(() => save.flush())}
            >
              Save now
            </button>
            <button
              type="button"
              disabled={!save.isScheduled()}
              onClick={wrap(() => save.cancel())}
            >
              Cancel
            </button>
            <output className="demo-state">{getState()}</output>
          </div>
          <p className="demo-note">The last saves on the server:</p>
          <ol className="demo-list">
            {server().map((value, index) => (
              <li key={index}>{value || '(empty)'}</li>
            ))}
          </ol>
        </div>
      ),
      'DebounceView',
    )

    const Row = reatomComponent(
      () => (
        <div className="demo-row">
          <input
            aria-label="Note"
            value={text()}
            placeholder="Type here"
            onChange={onChange}
          />
          <output className="demo-state">{getState()}</output>
        </div>
      ),
      'DebounceRow',
    )

    return {
      View,
      Row,
      trace: [save.schedule, save],
      source: [{ text: 'scheduled() !== null', target: save.isScheduled }],
      time: { with: [save.schedule, save] },
    }
  },
})
