import {
  abortVar,
  action,
  context,
  sleep,
  throwAbort,
  wrap,
} from '@reatom/core'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  subscribe,
  test,
  vi,
} from 'test'

import { reatomActionQueue, type ActionQueue } from './reatom-action-queue'

const wait = (ms: number) => wrap(vi.advanceTimersByTimeAsync(ms))
const statuses = (queue: ActionQueue) =>
  queue
    .jobs()
    .map((job) => job.status())
    .join(' ')

/** Adds a job of 100 ms that logs its start and end. */
const reatomLog = (queue: ActionQueue) => {
  const log: string[] = []
  const add = (label: string) =>
    queue.add(label, async () => {
      log.push(`start ${label}`)
      await wrap(sleep(100))
      log.push(`end ${label}`)
    })
  return { add, log }
}

describe('reatomActionQueue', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  test('runs one job at a time in the order of add', async () => {
    const queue = reatomActionQueue('queue')
    const { add, log } = reatomLog(queue)

    const first = add('a')
    add('b')
    expect(log).toEqual(['start a'])
    expect(queue.current()).toBe(first)
    expect(statuses(queue)).toBe('running pending')

    await wait(100)
    expect(log).toEqual(['start a', 'end a', 'start b'])
    expect(statuses(queue)).toBe('complete running')
    await wait(100)
    expect(statuses(queue)).toBe('complete complete')
    expect(queue.current()).toBe(null)
  })

  test('starts again after it was idle', async () => {
    const queue = reatomActionQueue('queue')
    const { add, log } = reatomLog(queue)

    add('a')
    await wait(500)
    add('b')
    await wait(100)
    expect(log).toEqual(['start a', 'end a', 'start b', 'end b'])
  })

  test('a job can add a job', async () => {
    const queue = reatomActionQueue('queue')
    const { add, log } = reatomLog(queue)

    queue.add('parent', async () => {
      add('child')
      await wrap(sleep(100))
      log.push('end parent')
    })
    expect(log).toEqual([])
    await wait(200)
    expect(log).toEqual(['end parent', 'start child', 'end child'])
  })

  test('runs a function without a promise', async () => {
    const queue = reatomActionQueue('queue')
    const run = vi.fn()

    const job = queue.add('sync', run)
    expect(run).toHaveBeenCalledTimes(1)
    await wait(0)
    expect(job.status()).toBe('complete')
  })

  test('a failed job keeps its error and the next one runs', async () => {
    const queue = reatomActionQueue('queue')
    const { add } = reatomLog(queue)

    const thrown = queue.add('thrown', () => {
      throw new Error('no disk')
    })
    const rejected = queue.add('rejected', () => Promise.reject('offline'))
    add('a')
    await wait(100)
    expect(statuses(queue)).toBe('failed failed complete')
    expect(thrown.error()?.message).toBe('no disk')
    expect(rejected.error()?.message).toBe('offline')
  })

  test('stopOnError aborts the pending jobs', async () => {
    const queue = reatomActionQueue({ name: 'queue', stopOnError: true })
    const { add, log } = reatomLog(queue)

    queue.add('bad', () => Promise.reject(new Error('no')))
    add('a')
    add('b')
    await wait(500)
    expect(statuses(queue)).toBe('failed aborted aborted')
    expect(log).toEqual([])

    add('c')
    await wait(100)
    expect(log).toEqual(['start c', 'end c'])
  })

  test('abort skips a pending job', async () => {
    const queue = reatomActionQueue('queue')
    const { add, log } = reatomLog(queue)

    add('a')
    add('b').abort()
    add('c')
    await wait(200)
    expect(statuses(queue)).toBe('complete aborted complete')
    expect(log).toEqual(['start a', 'end a', 'start c', 'end c'])
  })

  test('abort stops a running job and starts the next one', async () => {
    const queue = reatomActionQueue('queue')
    const { add, log } = reatomLog(queue)
    let signal!: AbortSignal

    const job = queue.add('long', async (jobSignal) => {
      signal = jobSignal
      await wrap(sleep(10_000))
      log.push('never')
    })
    add('a')
    await wait(50)
    expect(signal.aborted).toBe(false)
    job.abort()
    expect(job.status()).toBe('aborted')
    expect(signal.aborted).toBe(true)
    await wait(100)
    expect(log).toEqual(['start a', 'end a'])
    expect(job.error()).toBe(undefined)
    await wait(10_000)
    expect(log).toEqual(['start a', 'end a'])
  })

  test('a job that ignores its signal holds the queue until it ends', async () => {
    const queue = reatomActionQueue('queue')
    const { add, log } = reatomLog(queue)

    // Without `wrap` the function does not know about the abort.
    const job = queue.add('deaf', () => sleep(1000))
    add('a')
    job.abort()
    await wait(999)
    expect(log).toEqual([])
    expect(queue.current()).toBe(job)
    await wait(1)
    expect(log).toEqual(['start a'])
    expect(job.status()).toBe('aborted')
  })

  test('an abort error from inside the job is an abort, not a failure', async () => {
    const queue = reatomActionQueue({ name: 'queue', stopOnError: true })
    const { add } = reatomLog(queue)

    const job = queue.add('inner', async () => throwAbort('inner'))
    add('a')
    await wait(100)
    expect(job.error()).toBe(undefined)
    expect(statuses(queue)).toBe('aborted complete')
  })

  test('abort of the queue starts no other job', async () => {
    const queue = reatomActionQueue('queue')
    const { add, log } = reatomLog(queue)

    add('a')
    add('b')
    add('c')
    queue.abort()
    await wait(500)
    expect(statuses(queue)).toBe('aborted aborted aborted')
    expect(log).toEqual(['start a'])
    expect(queue.current()).toBe(null)
  })

  test('abort of an ended job changes nothing', async () => {
    const queue = reatomActionQueue('queue')
    const { add } = reatomLog(queue)

    const job = add('a')
    await wait(100)
    job.abort()
    expect(job.status()).toBe('complete')
  })

  test('clear removes only ended jobs', async () => {
    const queue = reatomActionQueue('queue')
    const { add } = reatomLog(queue)

    add('a')
    add('b')
    add('c')
    await wait(100)
    queue.clear()
    expect(queue.jobs().map((job) => job.label)).toEqual(['b', 'c'])
    await wait(200)
    queue.clear()
    expect(queue.jobs()).toEqual([])
  })

  test('jobs go on when the page that added them is left', async () => {
    const queue = reatomActionQueue('queue')
    const { add, log } = reatomLog(queue)
    const page = action(() => {
      const controller = abortVar.set()
      add('a')
      add('b')
      controller.abort('left')
    }, 'page')

    page()
    await wait(200)
    expect(log).toEqual(['start a', 'end a', 'start b', 'end b'])
  })

  test('a status change does not update the list of jobs', async () => {
    const queue = reatomActionQueue('queue')
    const { add } = reatomLog(queue)
    const job = add('a')
    const list = subscribe(queue.jobs)
    const status = subscribe(job.status)

    await wait(100)
    expect(list).toHaveBeenCalledTimes(1)
    expect(status.mock.calls).toEqual([['running'], ['complete']])
  })

  test('JSON.stringify reads the jobs and does not abort them', async () => {
    const queue = reatomActionQueue('queue')
    const { add } = reatomLog(queue)
    queue.add('bad', () => Promise.reject(new Error('no')))
    add('a')
    await wait(0)

    const json =
      '[{"id":1,"label":"bad","status":"failed","error":"no"},{"id":2,"label":"a","status":"running"}]'
    expect(JSON.stringify(queue.jobs())).toBe(json)
    expect(JSON.stringify(queue)).toBe(json)
    expect(statuses(queue)).toBe('failed running')
    await wait(100)
    expect(statuses(queue)).toBe('failed complete')
  })

  test('two contexts do not share a queue', () => {
    const queue = reatomActionQueue('queue')
    reatomLog(queue).add('a')

    expect(queue.jobs()).toHaveLength(1)
    context.start(() => expect(queue.jobs()).toEqual([]))
  })
})
