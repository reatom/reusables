# reatomStickToBottom

Keeps a scroll box at its end while the content grows, as in a chat or a build log. It stops when the user scrolls up, and follows again when they come back to the end.

## `reatomStickToBottom(options?)`

### Parameters

| Parameter             | Type     | Default | Description                                               |
| --------------------- | -------- | ------- | --------------------------------------------------------- |
| `options.name`        | `string` | auto    | Name for debugging. A string option is a name.            |
| `options.thresholdPx` | `number` | `24`    | A scroll down to this distance from the end follows again |

### Returns

An atom with the element of the box or `null`, made with `reatomHtmlRef`, and:

| Property      | Type                | Description                                                          |
| ------------- | ------------------- | -------------------------------------------------------------------- |
| `ref`         | React ref callback  | Give it to the element that scrolls. Read it during a Reatom render. |
| `isFollowing` | `Computed<boolean>` | `false` from the moment the user scrolls up                          |
| `scrollToEnd` | `Action<[], void>`  | Goes to the end and follows again                                    |

### Example

```tsx
import { atom, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'
import { reatomStickToBottom } from '#reatom/factory/reatom-stick-to-bottom'

const lines = atom<string[]>([], 'lines')
const log = reatomStickToBottom('log')

export const BuildLog = reatomComponent(
  () => (
    <section>
      <div ref={log.ref} tabIndex={0} style={{ height: 300, overflow: 'auto' }}>
        <pre>{lines().join('\n')}</pre>
      </div>
      {!log.isFollowing() && (
        <button type="button" onClick={wrap(() => log.scrollToEnd())}>
          Jump to latest
        </button>
      )}
    </section>
  ),
  'BuildLog',
)
```

The box needs a limited height and `overflow: auto`. `tabIndex={0}` lets the keyboard scroll it.

### What counts as a scroll by the user

- A move up by more than one pixel stops it. The wheel, touch, the keyboard, the
  scrollbar and `scrollIntoView` all count.
- Growth never stops it: new nodes, new text, a late image or a smaller box.
- Shorter content does not stop it. When all content fits in the box, it follows
  again.

### Notes

- A new element starts at the end, also when the user had scrolled up in the
  last one.
- Put text in an element inside the box, as the `<pre>` above. A font that loads
  late changes the size of that element, but not of text directly in the box.
- Use one instance for each box. Two elements would write to the same atom.
- While the user reads older content, a change above it moves the text in a
  browser without scroll anchoring (`overflow-anchor`).
- Code that empties the box, reads its size and fills it again in one task moves
  the box to the top, which counts as a scroll up. Call `scrollToEnd` after it.
- The jump is instant. A smooth scroll would lag behind fast text.
- The chat boxes of bolt.diy and other chat templates work the same way.
