import { action, atom, sleep, withAbort, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import { reatomStickToBottom } from './reatom-stick-to-bottom'

const words = [
  'The answer arrives word by word, and the box follows the newest line.',
  'Scroll up to read a line again. The box stays where you are, and the text still arrives below.',
  'Scroll back to the end, or press Jump to latest, and the box follows again.',
]
  .join(' ')
  .split(' ')

export default defineDemo({
  hint: 'Press Stream an answer, then scroll up in the box while the text arrives.',
  usage: `const chat = reatomStickToBottom('chat')

<div ref={chat.ref} style={{ height: 110, overflow: 'auto' }}>
  <p>{answer()}</p>
</div>
<button
  disabled={chat.isFollowing()}
  onClick={wrap(() => chat.scrollToEnd())}
>
  Jump to latest
</button>`,
  setup: () => {
    const chat = reatomStickToBottom('chat')
    const answer = atom('', 'answer')

    const stream = action(async () => {
      answer.set('')
      for (let i = 0; i < words.length * 7; i++) {
        await wrap(sleep(40))
        answer.set((text) => `${text}${words[i % words.length]} `)
      }
    }, 'stream').extend(withAbort())

    const Box = reatomComponent(
      () => (
        <div
          ref={chat.ref}
          role="region"
          aria-label="Answer"
          tabIndex={0}
          style={{
            border: '1px solid',
            borderRadius: 6,
            height: 110,
            overflow: 'auto',
            padding: 10,
          }}
        >
          <p>{answer()}</p>
        </div>
      ),
      'StickToBottomBox',
    )

    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <Box />
          <div className="demo-row">
            <button
              type="button"
              data-primary
              onClick={wrap(() => void stream())}
            >
              Stream an answer
            </button>
            <button
              type="button"
              disabled={chat.isFollowing()}
              onClick={wrap(() => chat.scrollToEnd())}
            >
              Jump to latest
            </button>
          </div>
          <div className="demo-row">
            <code>isFollowing</code>
            <output>{String(chat.isFollowing())}</output>
          </div>
        </div>
      ),
      'StickToBottomView',
    )

    return {
      View,
      trace: [stream, chat.isFollowing, chat.scrollToEnd],
      source: [
        { text: 'computed(() => following()', target: chat.isFollowing },
      ],
    }
  },
})
