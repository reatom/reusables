# reatomActionQueue

Runs functions one at a time, in the order you add them. Each one has its own status, error and abort, so a list of uploads or setup steps can show what happens.

## `reatomActionQueue(options?)`

### Parameters

| Parameter             | Type      | Default | Description                                    |
| --------------------- | --------- | ------- | ---------------------------------------------- |
| `options.name`        | `string`  | auto    | Name for debugging. A string option is a name. |
| `options.stopOnError` | `boolean` | `false` | Abort the pending jobs when a job fails        |

### Returns

| Property  | Type                             | Description                                                                  |
| --------- | -------------------------------- | ---------------------------------------------------------------------------- |
| `add`     | `Action<[label, run], QueueJob>` | Adds a job. It starts at once when no job runs. `run` gets an `AbortSignal`. |
| `jobs`    | `Computed<QueueJob[]>`           | All jobs in the order of `add`, also the ended ones                          |
| `current` | `Computed<null \| QueueJob>`     | The job that holds the queue, `null` when the queue is idle                  |
| `abort`   | `Action<[], void>`               | Aborts the running job and all pending ones                                  |
| `clear`   | `Action<[], void>`               | Removes the ended jobs from `jobs`                                           |

A `QueueJob` has:

| Property | Type                           | Description                                                       |
| -------- | ------------------------------ | ----------------------------------------------------------------- |
| `id`     | `number`                       | Key for a list                                                    |
| `label`  | `string`                       | The label from `add`                                              |
| `status` | `Computed<QueueJobStatus>`     | `'pending'`, `'running'`, `'complete'`, `'failed'` or `'aborted'` |
| `error`  | `Computed<Error \| undefined>` | Why the job failed                                                |
| `abort`  | `Action<[], void>`             | Skips a pending job or aborts a running one                       |

### Example

```tsx
import { wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'
import {
  reatomActionQueue,
  type QueueJob,
} from '#reatom/factory/reatom-action-queue'

const uploads = reatomActionQueue('uploads')

const upload = (file: File) =>
  uploads.add(file.name, async (signal) => {
    const response = await wrap(
      fetch('/api/files', { method: 'POST', body: file, signal }),
    )
    if (!response.ok) throw new Error(`Not saved: ${response.status}`)
  })

const Row = reatomComponent(
  ({ job }: { job: QueueJob }) => (
    <li>
      {job.label}: {job.status()}
      <button onClick={wrap(() => job.abort())}>Cancel</button>
    </li>
  ),
  'Row',
)

const Uploads = reatomComponent(
  () => (
    <ul>
      {uploads.jobs().map((job) => (
        <Row key={job.id} job={job} />
      ))}
    </ul>
  ),
  'Uploads',
)
```

The status is an atom of the job, so a change renders one row and not the list.

### Abort

- `job.abort()` sets the status at once. The next job starts when the function of
  this one has ended.
- `wrap` rejects on an abort, so a function that waits with `await wrap(…)` ends
  at once. The work behind the promise stops only when it gets `signal`.
- A function without `wrap` and `signal` runs to its end and holds the queue.
- Jobs go on when the component or route that added them is gone. Call
  `queue.abort()` to stop them.

### Wait for the end

`take` waits for the next change of `current`:

```ts
import { take, wrap } from '@reatom/core'

while (uploads.current() !== null) await wrap(take(uploads.current))
```

### Notes

- A job has no result. Set an atom in its function, and read it in a later job.
- A job that waits for a job behind it in the same queue never ends.
- Ended jobs stay in `jobs` until `clear`.
- `JSON.stringify` of a job or of the queue gives `id`, `label`, `status` and the
  error message, so a logger can print them.
- The queue is in memory. A reload of the page drops it.
- For one action where only the last call counts, use `withDebounce`, or
  `withAbort` from core.
- The step list of bolt.diy works on the same idea.
