import {
  abortVar,
  MAX_SAFE_TIMEOUT,
  noop,
  sleep,
  take,
  wrap,
  withAbort,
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

  // Atoms, not variables: two contexts must not share a run.
  const pausedFrom = atom(0, `${name}._pausedFrom`)
  const pausedMs = atom(0, `${name}._pausedMs`)
  // The current run's: a superseded run returns on its version check before it reads them.
  const target = atom(0, `${name}._target`)
  const runDelay = atom(0, `${name}._runDelay`)
  const dueAt = atom(0, `${name}._dueAt`)

  const paused: TimerAtom['paused'] = reatomBoolean(
    false,
    `${name}.paused`,
  ).extend(
    withChangeHook((isPaused) => {
      const now = Date.now()
      if (isPaused) {
        // `pauseAt` has stamped it already: this hook runs after the update
        pausedFrom.set((from) => from || now)
      } else if (pausedFrom()) {
        const from = pausedFrom()
        pausedMs.set((ms) => ms + now - from)
        pausedFrom.set(0)
      }
    }),
  )

  const intervalAtom: TimerAtom['interval'] = atom(interval, `${name}.interval`)

  const _versionAtom = atom(0, `${name}._versionAtom`)

  const setReading = (now: number) => {
    const remains = timerAtom.set(Math.max(0, target() + pausedMs() - now))
    const interval = intervalAtom()
    const steps = Math.ceil(runDelay() / interval)
    const stepsRemains = Math.ceil(remains / interval)
    progressAtom.set(
      remains ? +(1 - stepsRemains / steps).toFixed(progressPrecision) : 1,
    )
  }

  // Its own action, so `retime` can end the wait.
  const tick = action(async (ms: number) => {
    await wrap(sleep(ms))
  }, `${name}._tick`).extend(withAbort())

  const start: TimerAtom['start'] = action((delay: number, passed = 0) => {
    // eslint-disable-next-line no-param-reassign
    delay = Math.min(MAX_SAFE_TIMEOUT, delay)

    if (delay < intervalAtom())
      throw new ReatomError('delay less than interval')

    if (delay < passed) throw new ReatomError('passed more than delay')

    const version = _versionAtom.set((s) => s + 1)
    const start = Date.now()
    target.set(delay + start - passed)
    runDelay.set(delay)
    let remains = delay - passed

    // Before `paused.set(false)`: its change hook would fold the last run's `pausedFrom` into this one.
    pausedFrom.set(0)
    pausedMs.set(0)

    setReading(start)

    paused.set(false)

    // Without this the timer keeps its last reading when the caller is aborted.
    const abortSubscription = abortVar.subscribe(() => {
      if (version === _versionAtom() && timerAtom() > 0) stop()
    })

    return wrap(
      (async () => {
        try {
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

            remains = target() + pausedMs() - Date.now()
            if (remains <= 0) {
              dueAt.set(target() + pausedMs())
              break
            }

            const interval = intervalAtom()
            const tickDelay =
              remains < interval
                ? remains // reduce perf overload shift (when the sleep resolves after expected time)
                : remains % interval || interval

            await wrap(tick(tickDelay).catch(noop))

            if (version !== _versionAtom()) return false
            if (paused()) continue

            setReading(Date.now())
          }

          // Not `.finally(wrap(…))`: on React Native a wrapped finally is skipped once the run's frame is superseded.
          if (version !== _versionAtom()) return false
          timerAtom.set(0)
          return true
        } finally {
          abortSubscription.unsubscribe()
        }
      })(),
    )
  }, `${name}.start`)

  const stop: TimerAtom['stop'] = action(() => {
    _versionAtom.set((s) => s + 1)
    timerAtom.set(0)
    if (resetProgress) progressAtom.set(0)
    tick.abort(`${name}.stop`)
  }, `${name}.stop`)

  const pauseAt: TimerAtom['pauseAt'] = action((at: number) => {
    if (paused() || timerAtom() === 0) return
    pausedFrom.set(at)
    paused.set(true)
    setReading(at)
  }, `${name}.pauseAt`)

  // A pause still open is not in `pausedMs` yet: the run stands where it was paused.
  const remainsAt = (now: number) =>
    Math.max(0, target() + pausedMs() - (pausedFrom() || now))

  const retime: TimerAtom['retime'] = action((delay: number) => {
    if (timerAtom() === 0) return
    const next = Math.min(MAX_SAFE_TIMEOUT, delay)
    const change = next - runDelay()
    target.set((at) => at + change)
    runDelay.set(next)
    setReading(pausedFrom() || Date.now())
    // A run without time left ends now, also from a pause.
    if (timerAtom() === 0) {
      // The run ended before the open pause, so `dueAt` must not count it.
      pausedFrom.set(0)
      paused.set(false)
    }
    tick.abort(`${name}.retime`)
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
    passed: () => runDelay() - remainsAt(Date.now()),
    dueAt: () => dueAt(),
  }))
}
