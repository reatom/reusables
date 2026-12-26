import { action, sleep, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import { reatomActionQueue, type QueueJob } from './reatom-action-queue'

export default defineDemo({
  hint: 'Press Add steps, then abort one of them. The others still run one at a time.',
  usage: `const setup = reatomActionQueue('setup')

setup.add('Install packages', async (signal) => {
  await wrap(api.install({ signal }))
})

setup.jobs().map((job) => (
  <li key={job.id}>
    {job.label}: {job.status()}
    <button onClick={wrap(() => job.abort())}>Abort</button>
  </li>
))`,
  setup: () => {
    const setup = reatomActionQueue('setup')

    const addSteps = action(() => {
      setup.clear()
      setup.add('Write files', () => wrap(sleep(1000)))
      setup.add('Install packages', () => wrap(sleep(2500)))
      setup.add('Send report', async () => {
        await wrap(sleep(1000))
        throw new Error('offline')
      })
      setup.add('Start the app', () => wrap(sleep(1500)))
    }, 'addSteps')

    const Row = reatomComponent(({ job }: { job: QueueJob }) => {
      const status = job.status()
      const error = job.error()
      return (
        <li>
          <span style={{ marginRight: 'auto' }}>{job.label}</span>
          <output className={error ? 'demo-error' : undefined}>
            {error ? `failed: ${error.message}` : status}
          </output>
          <button
            type="button"
            aria-label={`Abort ${job.label}`}
            disabled={status !== 'pending' && status !== 'running'}
            onClick={wrap(() => job.abort())}
          >
            Abort
          </button>
        </li>
      )
    }, 'QueueRow')

    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <div className="demo-row">
            <button
              type="button"
              data-primary
              disabled={setup.current() !== null}
              onClick={wrap(() => addSteps())}
            >
              Add steps
            </button>
            <button
              type="button"
              disabled={setup.current() === null}
              onClick={wrap(() => setup.abort())}
            >
              Abort all
            </button>
          </div>
          <ol className="demo-list" aria-label="Steps">
            {setup.jobs().map((job) => (
              <Row key={job.id} job={job} />
            ))}
          </ol>
        </div>
      ),
      'ActionQueueView',
    )

    return {
      View,
      trace: [setup.add, setup.current, setup.abort],
      source: [
        { text: 'computed(() => jobs()', target: setup.jobs },
        { text: 'computed(() => current()', target: setup.current },
      ],
    }
  },
})
