import type { AtomLike } from '@reatom/core'
import {
  abortVar,
  action,
  atom,
  computed,
  context,
  MAX_SAFE_TIMEOUT,
  noop,
  withAbort,
  withChangeHook,
  wrap,
} from '@reatom/core'
import { afterEach, beforeEach, describe, expect, test, vi } from 'test'

import { reatomTimer } from './reatom-timer'

const tick = (ms: number) => wrap(vi.advanceTimersByTimeAsync(ms))
const keepLive = (...cs: AtomLike<unknown>[]) => {
  const offs = cs.map((c) => c.subscribe(() => {}))
  return () => offs.forEach((off) => off())
}
const secs = (timer: AtomLike<number>) => Math.ceil(timer() / 1000)

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
})

describe('reatomTimer pause', () => {
  test('freezes the remaining time while paused', async () => {
    const timer = reatomTimer('t')

    void timer.start(10_000)
    await tick(3000)
    expect(secs(timer)).toBe(7)

    timer.paused.setTrue()
    expect(timer.paused()).toBe(true)

    const frozen = timer()
    await tick(5000)
    expect(timer()).toBe(frozen)
  })

  test('resumes counting down from where it paused', async () => {
    const timer = reatomTimer('t')

    void timer.start(10_000)
    await tick(3000)
    timer.paused.setTrue()
    await tick(4000)
    timer.paused.setFalse()
    expect(timer.paused()).toBe(false)

    await tick(4000)
    expect(secs(timer)).toBe(3)

    await tick(3000)
    expect(timer()).toBe(0)
  })

  test('sets no timer of its own while paused', async () => {
    const timer = reatomTimer('t')

    void timer.start(10_000)
    await tick(2000)
    timer.paused.setTrue()
    await tick(1000) // the tick already asleep lands

    expect(vi.getTimerCount()).toBe(0)
  })

  test('a stop while paused ends the run at once', async () => {
    const timer = reatomTimer('t')

    let ranOut: boolean | undefined
    void timer.start(10_000).then((result) => {
      ranOut = result
    })
    await tick(2000)
    timer.paused.setTrue()
    await tick(1000)

    timer.stop()
    await tick(0)

    expect(ranOut).toBe(false)
  })
})

describe('reatomTimer pause survives restarts from a change hook (EMOM-like usage)', () => {
  const makeRoundsHarness = (
    timer: ReturnType<typeof reatomTimer>,
    duration: number,
    rounds: number,
  ) => {
    const round = atom(1, 'round')

    const values = computed(
      () => ({
        remaining: Math.ceil(timer() / 1000),
        running: round() <= rounds,
      }),
      'values',
    ).extend(
      withChangeHook(async (current) => {
        if (current.running && current.remaining === 0 && round() < rounds) {
          round.set(round() + 1)
          await wrap(timer.start(duration)) // restart inside a nested async context
        }
      }),
    )

    return { round, values }
  }

  test('paused keeps notifying subscribers on every restarted interval', async () => {
    const timer = reatomTimer('emom')
    const { round, values } = makeRoundsHarness(timer, 15_000, 5)
    const off = keepLive(timer, values)

    const seen: boolean[] = []
    const offPaused = timer.paused.subscribe((v) => seen.push(v))
    seen.length = 0 // drop the initial synchronous emit

    void timer.start(15_000)

    for (const target of [1, 2, 3, 4, 5]) {
      while (round() < target) await tick(1000)
      await tick(3000)

      const before = seen.length
      timer.paused.setTrue()
      await tick(0)
      expect(timer.paused()).toBe(true)
      expect(
        seen.slice(before),
        `pause notification on round ${target}`,
      ).toEqual([true])

      timer.paused.setFalse()
      await tick(0)
      expect(
        seen.slice(before),
        `resume notification on round ${target}`,
      ).toEqual([true, false])
    }

    offPaused()
    off()
  })

  test('pause + resume works independently on the 2nd, 3rd and 4th intervals', async () => {
    const timer = reatomTimer('emom')
    const { round, values } = makeRoundsHarness(timer, 20_000, 6)
    const off = keepLive(timer, values)

    void timer.start(20_000)

    for (const target of [2, 3, 4]) {
      while (round() < target) await tick(1000)
      await tick(3000)

      const remaining = timer()
      timer.paused.setTrue()
      expect(timer.paused()).toBe(true)
      await tick(5000)
      expect(timer()).toBe(remaining)
      expect(round()).toBe(target)

      timer.paused.setFalse()
      expect(timer.paused()).toBe(false)
    }

    while (round() === 4) await tick(1000)
    expect(round()).toBe(5)

    off()
  })
})

describe('reatomTimer countdown', () => {
  test('ticks once per interval down to zero, emitting a single 0', async () => {
    const timer = reatomTimer('t')

    const seen: number[] = []
    const offSeen = timer.subscribe((v) => seen.push(v))
    seen.length = 0 // drop the initial synchronous emit

    void timer.start(3000)
    expect(timer()).toBe(3000) // set synchronously, before the first tick
    await tick(3000)

    expect(timer()).toBe(0)
    // one emit per interval; the end's extra `set(0)` dedupes into the tick's 0
    expect(seen).toEqual([3000, 2000, 1000, 0])

    offSeen()
  })

  test('a sub-interval remainder is trimmed by the first tick', async () => {
    const timer = reatomTimer('t')

    void timer.start(2500)
    expect(timer()).toBe(2500)

    await tick(500) // 2500 % 1000 — the first tick lands on the interval grid
    expect(timer()).toBe(2000)
    await tick(1000)
    expect(timer()).toBe(1000)
    await tick(1000)
    expect(timer()).toBe(0)
  })

  test('start(delay, passed) resumes mid-run', async () => {
    const timer = reatomTimer('t')

    void timer.start(10_000, 3000) // 10s total, 3s already elapsed
    expect(timer()).toBe(7000)
    expect(timer.progress()).toBe(0.3)

    await tick(7000)
    expect(timer()).toBe(0)
    expect(timer.progress()).toBe(1)
  })

  test('passed equal to the whole delay finishes immediately', async () => {
    const timer = reatomTimer('t')

    let finished = false
    void timer.start(2000, 2000).then(() => {
      finished = true
    })
    expect(timer()).toBe(0)
    expect(timer.progress()).toBe(1)

    await tick(0)
    expect(finished).toBe(true)
  })

  test('a huge delay is clamped to MAX_SAFE_TIMEOUT', () => {
    const timer = reatomTimer('t')

    void timer.start(Number.MAX_SAFE_INTEGER)
    expect(timer()).toBe(MAX_SAFE_TIMEOUT)

    timer.stop()
  })

  test('the start promise resolves true exactly on the natural finish', async () => {
    const timer = reatomTimer('t')

    let ranOut: boolean | undefined
    void timer.start(2000).then((result) => {
      ranOut = result
    })

    await tick(1999)
    expect(ranOut).toBeUndefined()
    await tick(1)
    expect(ranOut).toBe(true)
    expect(timer()).toBe(0)
  })

  test('a stop cuts the run off: its promise resolves false', async () => {
    const timer = reatomTimer('t')

    const run = timer.start(10_000)
    await tick(2000)
    timer.stop()
    await tick(1000)

    expect(await run).toBe(false)
  })
})

describe('reatomTimer start validation', () => {
  test('rejects a delay shorter than one interval (incl. zero and negative)', () => {
    const timer = reatomTimer('t')
    expect(() => timer.start(500)).toThrow('delay less than interval')
    expect(() => timer.start(0)).toThrow('delay less than interval')
    expect(() => timer.start(-5000)).toThrow('delay less than interval')
  })

  test('rejects passed greater than the delay', () => {
    const timer = reatomTimer('t')
    expect(() => timer.start(2000, 2001)).toThrow('passed more than delay')
  })
})

describe('reatomTimer progress', () => {
  test('advances from 0 to 1 in interval steps', async () => {
    const timer = reatomTimer('t')

    const seen: number[] = []
    const offSeen = timer.progress.subscribe((v) => seen.push(v))
    seen.length = 0

    void timer.start(4000)
    await tick(4000)
    expect(seen).toEqual([0.25, 0.5, 0.75, 1])

    offSeen()
  })

  test('respects progressPrecision', async () => {
    const timer = reatomTimer({ name: 't', progressPrecision: 1 })

    void timer.start(3000)
    await tick(1000)
    expect(timer.progress()).toBe(0.3) // 1/3 rounded to 1 digit
    await tick(1000)
    expect(timer.progress()).toBe(0.7)
    await tick(1000)
    expect(timer.progress()).toBe(1)
  })

  test('stays at 1 after a natural finish, resets on stop', async () => {
    const timer = reatomTimer('t')

    void timer.start(2000)
    await tick(2000)
    expect(timer.progress()).toBe(1)

    void timer.start(2000)
    await tick(1000)
    timer.stop()
    expect(timer.progress()).toBe(0) // resetProgress default
  })

  test('resetProgress: false keeps progress on stop', async () => {
    const timer = reatomTimer({ name: 't', resetProgress: false })

    void timer.start(2000)
    await tick(1000)
    timer.stop()

    expect(timer()).toBe(0)
    expect(timer.progress()).toBe(0.5)
  })
})

describe('reatomTimer options', () => {
  test('custom interval drives the tick cadence and progress steps', async () => {
    const timer = reatomTimer({ name: 't', interval: 500 })

    void timer.start(2000)
    await tick(500)
    expect(timer()).toBe(1500)
    expect(timer.progress()).toBe(0.25)
    await tick(500)
    expect(timer()).toBe(1000)
    expect(timer.progress()).toBe(0.5)
    await tick(1000)
    expect(timer()).toBe(0)
    expect(timer.progress()).toBe(1)
  })

  test('a delay below a second runs on a matching interval', async () => {
    const timer = reatomTimer({ name: 't', interval: 100 })

    void timer.start(300)
    expect(timer()).toBe(300)
    await tick(100)
    expect(timer()).toBe(200)
    await tick(200)
    expect(timer()).toBe(0)

    expect(() => timer.start(50)).toThrow('delay less than interval')
  })

  test('interval can be changed mid-run', async () => {
    const timer = reatomTimer('t')

    void timer.start(10_000)
    await tick(1000)
    expect(timer()).toBe(9000)

    timer.interval.set(3000)
    // the tick already scheduled with the old interval still lands at t=2s…
    await tick(1000)
    expect(timer()).toBe(8000)
    expect(timer.progress()).toBe(0.25) // …but steps are recomputed: ceil(10s/3s) = 4
    // then the cadence realigns to the 3s grid
    await tick(2000)
    expect(timer()).toBe(6000)
    expect(timer.progress()).toBe(0.5)
    await tick(3000)
    expect(timer()).toBe(3000)
    expect(timer.progress()).toBe(0.75)
    await tick(3000)
    expect(timer()).toBe(0)
    expect(timer.progress()).toBe(1)
  })
})

describe('reatomTimer restart and supersession', () => {
  test('restart supersedes the old run: no stale ticks, no stale zero', async () => {
    const timer = reatomTimer('t')

    const seen: number[] = []
    const offSeen = timer.subscribe((v) => seen.push(v))

    void timer.start(10_000)
    await tick(3000)
    void timer.start(20_000)
    expect(timer()).toBe(20_000)

    await tick(0) // flush the 20_000 notification before resetting the log
    seen.length = 0
    await tick(8000) // t=11s: the old run would have finished at t=10s
    expect(timer()).toBe(12_000) // only the new run ticks
    expect(seen).not.toContain(0) // the old run never reached its end
    expect(seen).toEqual([
      19_000, 18_000, 17_000, 16_000, 15_000, 14_000, 13_000, 12_000,
    ])

    offSeen()
  })

  test("the superseded run's promise still resolves, to false", async () => {
    const timer = reatomTimer('t')

    let oldRun: boolean | undefined
    void timer.start(10_000).then((ranOut) => {
      oldRun = ranOut
    })
    await tick(1000)
    void timer.start(5000)

    await tick(1000) // the old run wakes, sees the version bump and returns
    expect(oldRun).toBe(false)
  })

  test('restart while paused starts unpaused with a fresh deadline', async () => {
    const timer = reatomTimer('t')

    void timer.start(10_000)
    await tick(2000)
    timer.paused.setTrue()
    await tick(3000) // t=5s, still paused

    void timer.start(6000) // restart while paused
    expect(timer.paused()).toBe(false)
    expect(timer()).toBe(6000)

    await tick(5999)
    expect(timer()).toBeGreaterThan(0)
    await tick(1)
    expect(timer()).toBe(0) // exactly 6s — no pause debt leaked into the new run
  })

  test('stop while paused kills the run for good', async () => {
    const timer = reatomTimer('t')

    void timer.start(10_000)
    await tick(2000)
    timer.paused.setTrue()
    timer.stop()

    expect(timer()).toBe(0)
    expect(timer.progress()).toBe(0)
    expect(timer.paused()).toBe(true) // stop keeps the flag; the next start clears it

    await tick(60_000) // nothing revives: no ticks, no wait left for a resume
    expect(timer()).toBe(0)

    void timer.start(4000)
    expect(timer.paused()).toBe(false)
    await tick(4000)
    expect(timer()).toBe(0)
  })
})

describe('reatomTimer pause accounting', () => {
  test('pause+resume inside one tick sleep still shifts the deadline', async () => {
    const timer = reatomTimer('t')

    void timer.start(10_000)
    await tick(200)
    timer.paused.setTrue()
    await tick(200)
    timer.paused.setFalse() // 200ms later, all within the first 1s sleep

    await tick(600) // the pending sleep resolves at t=1s
    expect(timer()).toBe(9200) // the 200ms pause was counted at press time, not when the run woke
    await tick(200) // the next tick realigns to the shifted grid
    expect(timer()).toBe(9000)
  })

  test('several pauses in one run accumulate', async () => {
    const timer = reatomTimer('t')

    void timer.start(10_000)
    await tick(2000)
    timer.paused.setTrue()
    await tick(3000)
    timer.paused.setFalse() // at t=5s: 3s of debt
    await tick(3000)
    timer.paused.setTrue() // t=8s
    await tick(4000)
    timer.paused.setFalse() // at t=12s: 7s of debt in total → finishes at t=17s

    await tick(4999)
    expect(timer()).toBeGreaterThan(0)
    await tick(1)
    expect(timer()).toBe(0)
  })

  test('pause before the first tick keeps the full delay', async () => {
    const timer = reatomTimer('t')

    void timer.start(10_000)
    timer.paused.setTrue() // immediately, before any tick

    await tick(60_000)
    expect(timer()).toBe(10_000) // froze at the full value, never ticked

    timer.paused.setFalse() // at t=60s
    await tick(9999)
    expect(timer()).toBeGreaterThan(0)
    await tick(1)
    expect(timer()).toBe(0) // exactly 10s after the resume
  })

  test('a redundant paused.set(true) does not restart the pause clock', async () => {
    const timer = reatomTimer('t')

    void timer.start(10_000)
    await tick(2000)
    timer.paused.setTrue() // t=2s
    await tick(2000)
    timer.paused.set(true) // no-op: already true, the change hook must not fire
    await tick(2000)
    timer.paused.setFalse() // at t=6s → 4s of debt (from t=2s), not 2s

    await tick(7999)
    expect(timer()).toBeGreaterThan(0)
    await tick(1)
    expect(timer()).toBe(0) // t=14s
  })

  test('pause during the final sub-interval stretch delays the finish', async () => {
    const timer = reatomTimer('t')

    void timer.start(2500)
    await tick(1500) // timer at 1000, the final sleep runs t=1.5s → t=2.5s
    expect(timer()).toBe(1000)

    await tick(200)
    timer.paused.setTrue() // t=1.7s, mid final sleep
    await tick(400)
    timer.paused.setFalse() // at t=2.1s → +400ms of debt, new end t=2.9s

    await tick(400) // t=2.5s: the pending sleep resolves and the run keeps going
    expect(timer()).toBe(400)
    await tick(400)
    expect(timer()).toBe(0)
  })

  test('two timer instances are fully independent', async () => {
    const t1 = reatomTimer('t1')
    const t2 = reatomTimer('t2')

    void t1.start(10_000)
    void t2.start(6000)
    await tick(2000)
    t1.paused.setTrue()
    await tick(2000) // t=4s
    expect(t1()).toBe(8000) // frozen
    expect(t2()).toBe(2000) // t2 keeps ticking, untouched by t1's pause

    await tick(2000) // t=6s: t2 finishes exactly on time
    expect(t2()).toBe(0)
    expect(t1()).toBe(8000)

    t1.paused.setFalse() // at t=6s → 4s of debt, ends at t=14s
    await tick(7999)
    expect(t1()).toBeGreaterThan(0)
    await tick(1)
    expect(t1()).toBe(0)
  })
})

describe('reatomTimer pauseAt', () => {
  test('reads what it read at `at`, though a tick has landed since', async () => {
    const timer = reatomTimer('t')

    void timer.start(60_000)
    await tick(10_700)
    const at = Date.now()
    await tick(500) // the t=11s tick lands meanwhile
    expect(timer()).toBe(49_000)

    timer.pauseAt(at)
    expect(timer.paused()).toBe(true)
    expect(timer()).toBe(49_300)
    expect(timer.progress()).toBe(0.17)
  })

  test('a resume counts the pause from `at`', async () => {
    const timer = reatomTimer('t')

    void timer.start(10_000)
    await tick(2400)
    const at = Date.now()
    await tick(500)
    timer.pauseAt(at) // t=2.9s, backdated to t=2.4s
    await tick(2100)
    timer.paused.setFalse() // at t=5s → 2.6s of debt, ends at t=12.6s

    await tick(7599)
    expect(timer()).toBeGreaterThan(0)
    await tick(1)
    expect(timer()).toBe(0)
  })

  test('leaves a paused timer as it is', async () => {
    const timer = reatomTimer('t')

    void timer.start(10_000)
    await tick(2000)
    timer.paused.setTrue() // t=2s
    await tick(1000)
    timer.pauseAt(Date.now() - 1500) // t=3s, backdated to t=1.5s
    expect(timer()).toBe(8000)
    await tick(2000)
    timer.paused.setFalse() // at t=5s → 3s of debt, counted from t=2s

    await tick(7999)
    expect(timer()).toBeGreaterThan(0)
    await tick(1)
    expect(timer()).toBe(0)
  })

  test('leaves a finished timer as it is', async () => {
    const timer = reatomTimer('t')

    void timer.start(2000)
    await tick(1800)
    const at = Date.now()
    await tick(400) // runs out at t=2s

    timer.pauseAt(at)
    expect(timer.paused()).toBe(false)
    expect(timer()).toBe(0)
  })

  test('leaves a timer that never started as it is', () => {
    const timer = reatomTimer('t')

    timer.pauseAt(Date.now())
    expect(timer.paused()).toBe(false)
    expect(timer.progress()).toBe(0)
  })
})

describe('reatomTimer retime', () => {
  test('a shorter delay ends the run when the new one is due', async () => {
    const timer = reatomTimer('t')
    const off = keepLive(timer)
    const ran = timer.start(10_000)
    await tick(3000)

    timer.retime(5000)

    expect(secs(timer)).toBe(2)
    await tick(2000)
    await wrap(expect(ran).resolves.toBe(true))
    expect(timer.dueAt()).toBe(Date.now())
    off()
  })

  test('a longer delay keeps the run going to the new end, its progress measured against it', async () => {
    const timer = reatomTimer('t')
    const off = keepLive(timer, timer.progress)
    void timer.start(10_000)
    await tick(5000)

    timer.retime(20_000)

    expect(secs(timer)).toBe(15)
    expect(timer.progress()).toBe(0.25)
    await tick(10_000)
    expect(secs(timer)).toBe(5)
    off()
  })

  test('says how long the run has gone, a pause left out', async () => {
    const timer = reatomTimer('t')
    const off = keepLive(timer)
    void timer.start(10_000)
    await tick(3000)
    timer.paused.set(true)
    await tick(4000)

    expect(timer.passed()).toBe(3000)
    timer.retime(5000)
    expect(secs(timer)).toBe(2)
    off()
  })

  test('two contexts do not share a run', async () => {
    const timer = reatomTimer('isolated')
    const [first, second] = [context.start(), context.start()]

    first.run(() => void timer.start(60_000))
    await wrap(vi.advanceTimersByTimeAsync(10_000))
    second.run(() => void timer.start(5_000))
    await wrap(vi.advanceTimersByTimeAsync(1_000))

    expect(first.run(() => timer())).toBe(49_000)
    expect(second.run(() => timer())).toBe(4_000)
  })

  test('retime to an end before the next tick ends on time', async () => {
    const timer = reatomTimer('retimed')
    const startedAt = Date.now()
    let endedAt = 0
    void timer.start(30_000).then(() => (endedAt = Date.now()))

    await wrap(vi.advanceTimersByTimeAsync(10_000))
    timer.retime(10_300)
    await wrap(vi.advanceTimersByTimeAsync(5_000))

    expect(endedAt - startedAt).toBe(10_300)
  })

  test('stop ends the start promise at once', async () => {
    const timer = reatomTimer('stopped')
    const result = vi.fn()
    void timer.start(5_000).then(result)

    await wrap(vi.advanceTimersByTimeAsync(100))
    timer.stop()
    await wrap(vi.advanceTimersByTimeAsync(0))

    expect(result).toHaveBeenCalledWith(false)
  })

  test.each([20, 0])(
    'retime to %i ms, less than the time gone, ends a paused run',
    async (delay) => {
      const timer = reatomTimer({ name: 'short', interval: 10 })
      const result = vi.fn()
      void timer.start(100, 50).then(result)
      timer.paused.setTrue()
      await tick(0)

      timer.retime(delay)
      await tick(0)

      expect(result).toHaveBeenCalledWith(true)
      expect(timer.progress()).toBe(1)
      expect(timer.paused()).toBe(false)
    },
  )

  test('an abort of the caller ends the run and keeps a newer one', async () => {
    const timer = reatomTimer('aborted')
    const open = action(() => timer.start(5000), 'open').extend(withAbort())

    open().catch(noop)
    await wrap(vi.advanceTimersByTimeAsync(1200))
    open.abort('left')
    expect(timer()).toBe(0)

    open().catch(noop)
    void timer.start(3000)
    open.abort('left')
    expect(timer()).toBe(3000)
    timer.stop()
  })

  test('an abort after the end keeps the progress', async () => {
    const timer = reatomTimer('finished')
    const open = action(() => timer.start(1000), 'open').extend(withAbort())

    open().catch(noop)
    await wrap(vi.advanceTimersByTimeAsync(1000))
    open.abort('left')

    expect(timer.progress()).toBe(1)
  })

  test('a retime to an end before the open pause is due at that end', async () => {
    const timer = reatomTimer('retimed')
    const startedAt = Date.now()
    const run = timer.start(10_000)
    await wrap(vi.advanceTimersByTimeAsync(4000))
    timer.paused.setTrue()
    await wrap(vi.advanceTimersByTimeAsync(10_000))

    timer.retime(3000)
    await wrap(vi.advanceTimersByTimeAsync(0))

    expect(await wrap(run)).toBe(true)
    expect(timer.dueAt() - startedAt).toBe(3000)
    expect(timer.paused()).toBe(false)
  })

  test('progress has the same steps and digits from the start', () => {
    const timer = reatomTimer({ name: 'steps', progressPrecision: 1 })
    void timer.start(3000, 1000)
    expect(timer.progress()).toBe(0.3)
    timer.retime(3000)
    expect(timer.progress()).toBe(0.3)
    timer.stop()
  })

  test('a stopped run leaves no listener on its caller', async () => {
    await wrap(
      abortVar.createAndRun(async () => {
        const { signal } = abortVar.get()!
        const add = vi.spyOn(signal, 'addEventListener')
        const isLive = ([, , options]: Parameters<
          typeof signal.addEventListener
        >) => !(options as AddEventListenerOptions).signal?.aborted
        const timer = reatomTimer('stopped')
        const run = timer.start(5000)
        const listeners = add.mock.calls.slice()
        expect(listeners.length).toBeGreaterThan(0)

        timer.stop()
        await wrap(run)
        await wrap(vi.advanceTimersByTimeAsync(10_000))

        expect(listeners.filter(isLive)).toHaveLength(0)
      }),
    )
  })
})
