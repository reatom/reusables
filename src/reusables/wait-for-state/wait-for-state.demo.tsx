import { action, atom, sleep, withAsync, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'
import { defineDemo } from '../../site/demo'
import { waitForState } from './wait-for-state'

export default defineDemo({
  hint: 'Run the check. Compare a successful retry with a timeout.',
  usage: `const result = await waitForState('the note to save', () => {
  if (status() !== 'saved') throw new Error('Still saving')
  return status()
})`,
  setup: () => {
    const attempts = atom(0, 'attempts')
    const result = atom('Idle', 'result')
    const saving = atom(false, 'saving')
    const save = action(async () => {
      await wrap(sleep(500))
      saving.set(false)
    }, 'save')
    const run = action(async (timeoutMs: number) => {
      attempts.set(0)
      result.set('Waiting')
      saving.set(true)
      const pending = save()
      try {
        const value = await waitForState(
          'save',
          () => {
            attempts.set((n) => n + 1)
            if (saving()) throw new Error('Still saving')
            return 'Saved'
          },
          { timeoutMs, intervalMs: 150 },
        )
        result.set(value)
      } catch (error) {
        result.set(error instanceof Error ? error.message : String(error))
      }
      await wrap(pending)
    }, 'run').extend(withAsync())
    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <div className="demo-row">
            <button
              type="button"
              disabled={run.pending() > 0}
              data-primary
              onClick={wrap(() => run(2000))}
            >
              Wait for save
            </button>
            <button
              type="button"
              disabled={run.pending() > 0}
              onClick={wrap(() => run(300))}
            >
              Time out
            </button>
          </div>
          <div className="demo-row">
            <span>Attempts</span>
            <output>{attempts()}</output>
          </div>
          <output>{result()}</output>
        </div>
      ),
      'WaitView',
    )
    return { View, trace: [attempts, result] }
  },
})
