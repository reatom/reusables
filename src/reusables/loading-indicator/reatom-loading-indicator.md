# reatomLoadingIndicator

Hide the spinner for quick requests and keep it visible long enough for slower ones.

## `reatomLoadingIndicator(loading, options?)`

### Parameters

| Parameter              | Default   | Description                                                                                                                                 |
| ---------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `loading`              | Required  | A boolean atom or computed that does not throw. For concurrent requests, use a computed that checks whether the pending count exceeds zero. |
| `options.delayMs`      | `300`     | How long to wait before showing the indicator, in milliseconds.                                                                             |
| `options.minVisibleMs` | `800`     | Minimum time on screen, in milliseconds.                                                                                                    |
| `options.name`         | Generated | Name of the computed.                                                                                                                       |

### Returns

A boolean computed. Read it in a reactive view or subscribe to it. The first subscriber starts the timers. The last unsubscribe cancels them and resets the indicator.

### Example

```ts
import { atom } from '@reatom/core'
import { reatomLoadingIndicator } from '#reatom/factory/reatom-loading-indicator'

export const loading = atom(false, 'loading')
export const showSpinner = reatomLoadingIndicator(loading, {
  delayMs: 300,
  minVisibleMs: 800,
})
```

### Notes

Keep a subscriber mounted across view changes if you want to preserve the timer. A new request during the minimum display time keeps the indicator visible. It does not restart the minimum time. Use the original loading state to disable controls.
