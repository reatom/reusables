import {
  MAX_SAFE_TIMEOUT,
  sleep,
  take,
  wrap,
  withChangeHook,
  type BooleanAtom,
  reatomBoolean,
  type Action,
  action,
  type Atom,
  atom,
  type AtomLike,
  named,
  ReatomError,
} from '@reatom/core'

/** Ms remaining to the end of the timer */
export interface TimerAtom extends AtomLike<number> {
  /** From 0 to 1, `(delay - remains) / delay` */
  progress: AtomLike<number>
  /** Interval in ms */
  interval: Atom<number>
  /**
   * Both in ms. Resolves true once the run has run out, false if a stop or a
   * restart cut it off.
   */
  start: Action<[delay: number, passed?: number], Promise<boolean>>
  stop: Action<[], void>
  paused: BooleanAtom
  /**
   * Pauses a running timer as of `at`, a `Date.now()` already past: it reads
   * what it read then.
   */
  pauseAt: Action<[at: number], void>
  /**
   * Gives the run under way a new delay in ms, measured from its start: what
   * has passed stays passed, paused or not.
   */
  retime: Action<[delay: number], void>
  /** Ms the run under way has gone, its pauses left out. */
  passed: () => number
  /**
   * When the last run that ran out was due to: earlier than its end was seen
   * when JS timers were suspended through it (a background tab, a backgrounded
   * React Native app). Chain the next run from here to lose no time.
   */
  dueAt: () => number
}

export const reatomTimer = (
  options:
    | string
    | {
        name?: string
        /** Ms */
        interval?: number
        progressPrecision?: number
        resetProgress?: boolean
      } = {},
): TimerAtom => {
  const {
    name = named('timerAtom'),
    interval = 1000,
    progressPrecision = 2,
    resetProgress = true,
  } = typeof options === 'string' ? { name: options } : options
  // `_` keeps both out of the logger: they change on every tick.
  const timerAtom = atom(0, `${name}._remains`)

  const progressAtom = atom(0, `${name}._progress`)

  let pausedFrom = 0
  let pausedMs = 0
  // The current run's: a superseded run returns on its version check before it reads them.
  let target = 0
  let runDelay = 0
  let dueAt = 0

  const paused: TimerAtom['paused'] = reatomBoolean(
    false,
    `${name}.paused`,
  ).extend(
    withChangeHook((isPaused) => {
      const now = Date.now()
      if (isPaused) {
        pausedFrom ||= now // `pauseAt` has stamped it already: this hook runs after the update
      } else if (pausedFrom) {
        pausedMs += now - pausedFrom
        pausedFrom = 0
      }
    }),
  )

  const intervalAtom: TimerAtom['interval'] = atom(interval, `${name}.interval`)

  const _versionAtom = atom(0, `${name}._versionAtom`)

  const setReading = (now: number) => {
    const remains = timerAtom.set(Math.max(0, target + pausedMs - now))
    const interval = intervalAtom()
    const steps = Math.ceil(runDelay / interval)
    const stepsRemains = Math.ceil(remains / interval)
    progressAtom.set(+(1 - stepsRemains / steps).toFixed(progressPrecision))
  }

  const start: TimerAtom['start'] = action((delay: number, passed = 0) => {
    // eslint-disable-next-line no-param-reassign
    delay = Math.min(MAX_SAFE_TIMEOUT, delay)

    if (delay < intervalAtom())
      throw new ReatomError('delay less than interval')

    if (delay < passed) throw new ReatomError('passed more than delay')

    const version = _versionAtom.set((s) => s + 1)
    const start = Date.now()
    target = delay + start - passed
    runDelay = delay
    let remains = delay - passed

    // Before `paused.set(false)`: its change hook would fold the last run's `pausedFrom` into this one.
    pausedFrom = 0
    pausedMs = 0

    timerAtom.set(remains)

    progressAtom.set(passed / delay)

    paused.set(false)

    return wrap(
      (async () => {
        while (true) {
          if (paused()) {
            // No `remains` recompute here, or the run could finish mid-pause; the change hook times the pause at press.
            // A stop or a restart ends the wait too, so a run paused for good lets go the moment it is cut off.
            await wrap(
              take(() => paused() && version === _versionAtom(), 'resumed'),
            )
            if (version !== _versionAtom()) return false
            continue
          }

          remains = target + pausedMs - Date.now()
          if (remains <= 0) {
            dueAt = target + pausedMs
            break
          }

          const interval = intervalAtom()
          const tickDelay =
            remains < interval
              ? remains // reduce perf overload shift (when the sleep resolves after expected time)
              : remains % interval || interval

          await wrap(sleep(tickDelay))

          if (version !== _versionAtom()) return false
          if (paused()) continue

          setReading(Date.now())
        }

        // Not `.finally(wrap(…))`: on React Native a wrapped finally is skipped once the run's frame is superseded.
        if (version !== _versionAtom()) return false
        timerAtom.set(0)
        return true
      })(),
    )
  }, `${name}.start`)

  const stop: TimerAtom['stop'] = action(() => {
    _versionAtom.set((s) => s + 1)
    timerAtom.set(0)
    if (resetProgress) progressAtom.set(0)
  }, `${name}.stop`)

  const pauseAt: TimerAtom['pauseAt'] = action((at: number) => {
    if (paused() || timerAtom() === 0) return
    pausedFrom = at
    paused.set(true)
    setReading(at)
  }, `${name}.pauseAt`)

  // A pause still open is not in `pausedMs` yet: the run stands where it was paused.
  const remainsAt = (now: number) =>
    Math.max(0, target + pausedMs - (pausedFrom || now))

  const retime: TimerAtom['retime'] = action((delay: number) => {
    if (timerAtom() === 0) return
    const next = Math.min(MAX_SAFE_TIMEOUT, delay)
    target += next - runDelay
    runDelay = next
    setReading(pausedFrom || Date.now())
  }, `${name}.retime`)

  // `.extend`, not `Object.assign`: it refuses to shadow the base API (`set`, `subscribe`, `extend`).
  return timerAtom.extend(() => ({
    progress: progressAtom,
    interval: intervalAtom,
    start,
    stop,
    paused,
    pauseAt,
    retime,
    passed: () => runDelay - remainsAt(Date.now()),
    dueAt: () => dueAt,
  }))
}
