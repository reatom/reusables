import {
  action,
  atom,
  context,
  isAbort,
  sleep,
  withAbort,
  wrap,
} from '@reatom/core'
import { afterEach, assert, beforeEach, expect, test, vi } from 'vitest'

import { waitForState } from './wait-for-state'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'performance'] })
})
afterEach(() => {
  vi.useRealTimers()
})

test('retries at the given interval and returns the first passing result', async () => {
  let attempts = 0
  const waiting = waitForState(
    'the third attempt',
    async () => {
      attempts += 1
      if (attempts < 3) {
        throw new Error(`attempt ${attempts}`)
      }
      return 'ready'
    },
    { timeoutMs: 1000, intervalMs: 7 },
  )
  await vi.advanceTimersByTimeAsync(6)
  expect(attempts).toBe(1)
  await vi.advanceTimersByTimeAsync(1)
  expect(attempts).toBe(2)
  await vi.advanceTimersByTimeAsync(7)

  await expect(waiting).resolves.toBe('ready')
  expect(attempts).toBe(3)
})

test('names the transition and keeps the last failure when the budget runs out', async () => {
  const failures: Error[] = []
  const waiting = waitForState(
    'the wide layout',
    () => {
      const failure = new Error(`still compact, attempt ${failures.length + 1}`)
      failures.push(failure)
      throw failure
    },
    { timeoutMs: 30, intervalMs: 10 },
  )
  const settled = waiting.catch((error: unknown) => error)
  await vi.advanceTimersByTimeAsync(30)
  const error = await settled

  assert(error instanceof Error)
  expect(error.message).toBe(
    'Timed out waiting for the wide layout. Last error: still compact, attempt 3',
  )
  expect(failures).toHaveLength(3)
  expect(error.cause).toBe(failures[2])
})

test('rejects at the timeout when the interval is longer than the budget', async () => {
  let attempts = 0
  let rejected = false
  const waiting = waitForState(
    'the slow poll',
    () => {
      attempts += 1
      throw new Error('not yet')
    },
    { timeoutMs: 100, intervalMs: 10_000 },
  )
  void waiting.catch(() => {
    rejected = true
  })
  await vi.advanceTimersByTimeAsync(100)

  expect(rejected).toBe(true)
  expect(attempts).toBe(1)
})

test('in a Reatom frame, retries read that frame and the caller resumes in it', async () => {
  const frame = context.start()
  const count = atom(0, 'test.waitForState.count')
  let attempts = 0
  const resumed = frame.run(async () => {
    count.set(1)
    const seen = await waitForState(
      'the second attempt',
      () => {
        attempts += 1
        if (attempts < 2) {
          throw new Error('first attempt')
        }
        return count()
      },
      { timeoutMs: 100, intervalMs: 10 },
    )
    return { seen, resumedIn: context() }
  })
  await vi.advanceTimersByTimeAsync(10)
  const { seen, resumedIn } = await resumed

  expect(seen).toBe(1)
  expect(resumedIn).toBe(frame)
})

test('in a Reatom frame, stops retrying once that frame aborts', async () => {
  let attempts = 0
  const pending = action(
    () =>
      waitForState(
        'a state that never arrives',
        () => {
          attempts += 1
          throw new Error('not yet')
        },
        { timeoutMs: 1000, intervalMs: 10 },
      ),
    'test.waitForState.pending',
  ).extend(withAbort())
  const settled = pending().catch((error: unknown) => error)
  pending.abort('test abort')
  await vi.advanceTimersByTimeAsync(100)

  expect(isAbort(await settled)).toBe(true)
  expect(attempts).toBe(1)
  expect(vi.getTimerCount()).toBe(0)
})

test('a zero budget still checks the current state once', async () => {
  const check = vi.fn(() => false)
  await expect(waitForState('ready', check, { timeoutMs: 0 })).resolves.toBe(
    false,
  )
  expect(check).toHaveBeenCalledTimes(1)
})

test('retries a superseded request while the caller remains active', async () => {
  const frame = context.start()
  const query = action(async () => {
    await wrap(sleep(2))
    return 'ready'
  }, 'query').extend(withAbort())
  let attempts = 0
  const waiting = frame.run(() =>
    waitForState(
      'a fresh result',
      () => {
        attempts++
        return query()
      },
      { intervalMs: 10, timeoutMs: 100 },
    ),
  )
  const newer = frame.run(() => query())
  await vi.advanceTimersByTimeAsync(20)
  await expect(newer).resolves.toBe('ready')
  await expect(waiting).resolves.toBe('ready')
  expect(attempts).toBe(2)
})

test('aborting the caller cancels an active query and prevents retries', async () => {
  const aborted = vi.fn()
  const query = action(async () => {
    try {
      await wrap(sleep(100))
      return 'ready'
    } catch (error) {
      if (isAbort(error)) aborted()
      throw error
    }
  }, 'query').extend(withAbort())
  const check = vi.fn(() => query())
  const caller = action(
    () =>
      waitForState('query result', check, { intervalMs: 10, timeoutMs: 500 }),
    'caller',
  ).extend(withAbort())

  const result = caller().catch((error: unknown) => error)
  expect(check).toHaveBeenCalledOnce()
  caller.abort('closed')
  await vi.advanceTimersByTimeAsync(0)
  expect(isAbort(await result)).toBe(true)
  expect(aborted).toHaveBeenCalledOnce()
  await vi.advanceTimersByTimeAsync(500)
  expect(check).toHaveBeenCalledOnce()
})
