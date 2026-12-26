import {
  abortVar,
  action,
  atom,
  bind,
  computed,
  isAbort,
  named,
  noop,
  ReatomAbortController,
  type Action,
  type Computed,
} from '@reatom/core'

export type QueueJobStatus =
  'pending' | 'running' | 'complete' | 'failed' | 'aborted'

/** One function in the queue. */
export interface QueueJob {
  id: number
  label: string
  status: Computed<QueueJobStatus>
  /** Why the job failed. */
  error: Computed<Error | undefined>
  /** Skips a pending job or aborts a running one. */
  abort: Action<[], void>
  /** For loggers: without it `JSON.stringify` would call `abort`. */
  toJSON: () => object
}

export interface ActionQueue {
  /**
   * Adds a job and returns it. It starts at once when no job runs. Give
   * `signal` to the work that must stop on an abort.
   */
  add: Action<[label: string, run: (signal: AbortSignal) => unknown], QueueJob>
  /** All jobs, in the order of `add`, also the ended ones. */
  jobs: Computed<QueueJob[]>
  /** The job that holds the queue, or `null` when the queue is idle. */
  current: Computed<null | QueueJob>
  /** Aborts the running job and all pending ones. */
  abort: Action<[], void>
  /** Removes the ended jobs from `jobs`. */
  clear: Action<[], void>
  /** For loggers: without it `JSON.stringify` would call the actions. */
  toJSON: () => object
}

/**
 * Runs functions one at a time, in the order of `add`. Each job has its own
 * status, error and abort.
 *
 * @example
 *   const setup = reatomActionQueue('setup')
 *
 *   setup.add('Install', (signal) => wrap(api.install({ signal })))
 *   const build = setup.add('Build', (signal) => wrap(api.build({ signal })))
 *
 *   build.status() // 'pending' until the install ends
 *   build.abort() // 'aborted', and it never starts
 */
export const reatomActionQueue = (
  options:
    | string
    | {
        name?: string
        /** Abort the pending jobs when a job fails. */
        stopOnError?: boolean
      } = {},
): ActionQueue => {
  const { name = named('actionQueue'), stopOnError = false } =
    typeof options === 'string' ? { name: options } : options

  interface InnerJob extends QueueJob {
    start: () => void
  }
  const lastId = atom(0, `${name}._lastId`)
  const jobs = atom<InnerJob[]>([], `${name}._jobs`)
  const current = atom<null | InnerJob>(null, `${name}._current`)

  const startNext = () => {
    const next = jobs().find((job) => job.status() === 'pending') ?? null
    current.set(next)
    next?.start()
  }

  const abortPending = () => {
    for (const job of jobs()) if (job.status() === 'pending') job.abort()
  }

  const add: ActionQueue['add'] = action((label, run) => {
    const id = lastId.set((last) => last + 1)
    const jobName = `${name}.job#${id}`
    const status = atom<QueueJobStatus>('pending', `${jobName}._status`)
    const error = atom<Error | undefined>(undefined, `${jobName}._error`)
    const controller = new ReatomAbortController(jobName)

    const start = () => {
      const work = run
      run = noop // An ended job must not keep the data of its function.
      status.set('running')
      // `spawn`: the job goes on when the page that added it is left.
      void abortVar.spawn(() => {
        const settle = bind((end: QueueJobStatus, reason?: unknown) => {
          // After an abort the function can still return or fail.
          if (status() === 'running') {
            status.set(end)
            if (end === 'failed') {
              error.set(
                reason instanceof Error ? reason : new Error(String(reason)),
              )
              if (stopOnError) abortPending()
            }
          }
          // Only now: a function that ignores its signal still holds the queue.
          startNext()
        })
        // The async function turns a throw before the first `await` into a reject.
        abortVar
          .run(controller, async () => work(controller.signal))
          .then(
            () => settle('complete'),
            (reason) => settle(isAbort(reason) ? 'aborted' : 'failed', reason),
          )
      })
    }

    const job: InnerJob = {
      id,
      label,
      start,
      status: computed(() => status(), `${jobName}.status`),
      error: computed(() => error(), `${jobName}.error`),
      abort: action(() => {
        if (status() !== 'pending' && status() !== 'running') return
        status.set('aborted')
        run = noop
        controller.abort('abort')
      }, `${jobName}.abort`),
      toJSON: () => ({
        id,
        label,
        status: status(),
        error: error()?.message,
      }),
    }
    jobs.set((list) => [...list, job])
    if (current() === null) startNext()
    return job
  }, `${name}.add`)

  return {
    add,
    jobs: computed(() => jobs(), `${name}.jobs`),
    current: computed(() => current(), `${name}.current`),
    abort: action(() => {
      abortPending()
      current()?.abort()
    }, `${name}.abort`),
    clear: action(() => {
      jobs.set((list) =>
        list.filter((job) => job === current() || job.status() === 'pending'),
      )
    }, `${name}.clear`),
    toJSON: () => jobs(),
  }
}
