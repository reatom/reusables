import { atom, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import { reatomClipboard } from './reatom-clipboard'

const labels = { idle: 'Copy', copied: 'Copied', failed: 'Not copied' }

export default defineDemo({
  hint: 'Press Copy, then paste into the second field. Press again to restart the time.',
  usage: `const clipboard = reatomClipboard({ name: 'clipboard' })

<button onClick={wrap(() => clipboard.copy(text()))}>
  {clipboard() === 'copied' ? 'Copied' : 'Copy'}
</button>`,
  setup: () => {
    const clipboard = reatomClipboard({ name: 'clipboard' })
    const text = atom('Hello from Reatom', 'text')

    const CopyButton = reatomComponent(
      () => (
        <button
          type="button"
          data-primary
          onClick={wrap(() => clipboard.copy(text()))}
        >
          {labels[clipboard()]}
        </button>
      ),
      'CopyButton',
    )

    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <label className="demo-field">
            Text
            <input
              value={text()}
              onChange={wrap((event) => text.set(event.currentTarget.value))}
            />
          </label>
          <div className="demo-row">
            <CopyButton />
            <code>clipboard()</code>
            <output className="demo-state">{clipboard()}</output>
          </div>
          {clipboard.copy.error() && (
            <p className="demo-error">{clipboard.copy.error()?.message}</p>
          )}
          <label className="demo-field">
            Paste here
            <input />
          </label>
        </div>
      ),
      'ClipboardView',
    )

    const Row = reatomComponent(
      () => (
        <div className="demo-row">
          <code>{text()}</code>
          <CopyButton />
        </div>
      ),
      'ClipboardRow',
    )

    return {
      View,
      Row,
      trace: [clipboard, clipboard.copy],
      source: [{ text: 'status.set(result)', target: clipboard }],
    }
  },
})
