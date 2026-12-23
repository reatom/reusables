# reatomClipboard

Factory for a copy button: copies text and shows "copied" or "failed" for a short time.

## `reatomClipboard(options?)`

Returns an atom with the status and a `copy` action. The status is `'idle'`, `'copied'` or `'failed'`.

### Parameters

| Parameter        | Type     | Default       | Description                                                   |
| ---------------- | -------- | ------------- | ------------------------------------------------------------- |
| `options.showMs` | `number` | `2000`        | How long the result stays before the status is `'idle'` again |
| `options.name`   | `string` | `'clipboard'` | Name of the atom                                              |

### Returns

| Property       | Type                              | Description                                        |
| -------------- | --------------------------------- | -------------------------------------------------- |
| `clipboard()`  | `'idle' \| 'copied' \| 'failed'`  | The status                                         |
| `copy`         | `Action<[string], Promise<void>>` | Writes the text to the clipboard                   |
| `copy.error()` | `Error \| undefined`              | Why the last copy failed. The next copy clears it. |

`copy` has `withAsync`, so `copy.ready()` and `copy.pending()` work too.

### Example

```tsx
import { wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'
import { reatomClipboard } from '#reatom/factory/reatom-clipboard'

const clipboard = reatomClipboard({ name: 'clipboard' })

const CopyButton = reatomComponent(
  () => (
    <button onClick={wrap(() => clipboard.copy('Hello'))}>
      {clipboard() === 'copied' ? 'Copied' : 'Copy'}
    </button>
  ),
  'CopyButton',
)
```

### Notes

- Call `copy` in the click handler, with no `await` before it. Browsers can
  refuse a write that does not start in the click. Load the text before the
  click.
- It does not ask for a permission. When the browser refuses, the status is
  `'failed'` and `copy.error()` has the reason.
- The browser has a clipboard only in a secure context: `https` pages and local
  addresses such as `localhost` and `127.0.0.1`. On other pages each copy fails.
- The result of a second copy restarts the time. Until then the old result stays
  for its own time. When two copies run together, only the last
  one sets the status, and the promise of the first one is aborted.
- The copy and its status go on when the component that called `copy` is gone,
  for example a menu that closes on the click.
- Each button that shows its own status needs its own `reatomClipboard`.
- On a server the status is `'idle'`. Nothing touches the browser before the
  first `copy`.
