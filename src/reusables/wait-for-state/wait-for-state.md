# waitForState

Retry a test assertion in the same Reatom context until it passes or times out.

## `waitForState(description, check, options?)`

### Parameters

| Parameter            | Default  | Description                                                        |
| -------------------- | -------- | ------------------------------------------------------------------ |
| `description`        | Required | The transition to name in a timeout error.                         |
| `check`              | Required | A synchronous or asynchronous assertion. Throw or reject to retry. |
| `options.timeoutMs`  | `5000`   | Time budget for retries, in milliseconds. Zero allows one attempt. |
| `options.intervalMs` | `25`     | Pause after a failed attempt, in milliseconds.                     |

### Returns

A promise of the first successful result. Even `false` counts as success. On timeout, the error keeps the last failure as its `cause`. A running check must settle on its own.

### Example

```ts
import { atom } from '@reatom/core'
import { waitForState } from '#reatom/utility/wait-for-state'

export const status = atom('idle', 'status')

export const waitForSave = () =>
  waitForState('the note to save', () => {
    const current = status()
    if (current !== 'saved') throw new Error('Status is ' + current)
    return current
  })
```

### Notes

Await the call directly in a Reatom frame. Each attempt starts in that frame and the caller resumes there. Inside an asynchronous check, use `wrap` for its own awaits. A cancelled request inside the check counts as a failed attempt. Aborting the caller stops retries. You can also use this helper outside Reatom.
