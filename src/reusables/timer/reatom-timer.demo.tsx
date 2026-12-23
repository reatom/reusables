import {
  action,
  atom,
  computed,
  withAbort,
  withDisconnectHook,
  wrap,
} from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import { reatomTimer } from './reatom-timer'

export default defineDemo({
  hint: 'Press Start, then Pause: the time left stands still until Resume.',
  usage: `const rest = reatomTimer('rest')

const finished = await wrap(rest.start(10_000)) // false after a stop

rest() // ms left
rest.paused.toggle()
rest.retime(15_000) // the time gone stays gone`,
  setup: () => {
    const rest = reatomTimer('rest').extend(
      withDisconnectHook((rest) => rest.stop()),
    )
    const length = atom(10_000, 'length')
    const result = atom<'–' | 'pending' | 'true' | 'false'>('–', 'result')

    const run = action(async () => {
      length.set(10_000)
      result.set('pending')
      const finished = await wrap(rest.start(length()))
      result.set(finished ? 'true' : 'false')
    }, 'run').extend(withAbort())

    const addTime = action(() => {
      rest.retime(length.set((ms) => ms + 5000))
    }, 'addTime')

    const running = computed(() => rest() > 0, 'running')
    const secondsLeft = computed(() => Math.ceil(rest() / 1000), 'secondsLeft')

    const MainButton = reatomComponent(
      () => (
        <button
          type="button"
          data-primary
          onClick={wrap(() => {
            if (running()) rest.paused.toggle()
            else void run()
          })}
        >
          {!running() ? 'Start' : rest.paused() ? 'Resume' : 'Pause'}
        </button>
      ),
      'TimerMainButton',
    )

    // `role="timer"`: a screen reader does not read each tick aloud.
    const Seconds = reatomComponent(
      () => (
        <output className="demo-value" role="timer" aria-label="Time left">
          {secondsLeft()} s
        </output>
      ),
      'TimerSeconds',
    )

    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <div className="demo-row">
            <Seconds />
            <MainButton />
            <button
              type="button"
              disabled={!running()}
              onClick={wrap(() => addTime())}
            >
              +5 s
            </button>
            <button
              type="button"
              disabled={!running()}
              onClick={wrap(() => rest.stop())}
            >
              Stop
            </button>
          </div>
          <dl className="demo-state">
            <dt>rest.progress()</dt>
            <dd>{rest.progress()}</dd>
            <dt>rest.paused()</dt>
            <dd>{String(rest.paused())}</dd>
            <dt>await rest.start()</dt>
            <dd>{result()}</dd>
          </dl>
        </div>
      ),
      'TimerView',
    )

    const Row = reatomComponent(
      () => (
        <div className="demo-row">
          <MainButton />
          <Seconds />
        </div>
      ),
      'TimerRow',
    )

    return {
      View,
      Row,
      trace: [rest, rest.start, rest.paused, rest.retime, rest.stop],
      source: [
        {
          text: 'timerAtom.set(Math.max(0, target() + pausedMs() - now))',
          target: rest,
        },
        {
          text: 'progressAtom.set(+(1 - stepsRemains / steps).toFixed(progressPrecision))',
          target: rest.progress,
        },
      ],
      time: { with: [rest, rest.paused] },
    }
  },
})
