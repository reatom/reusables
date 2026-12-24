import { atom, computed, withAsyncData, wrap } from '@reatom/core'
import { afterEach, beforeEach, describe, expect, test, vi } from 'test'

import { withRefetchOn, type RefetchSource } from './with-refetch-on'

/** A source the test fires by hand; it records who is still subscribed. */
const reatomSignal = () => {
  const listeners = new Set<(delayMs?: number) => void>()
  const source: RefetchSource = (refetch) => {
    listeners.add(refetch)
    return () => listeners.delete(refetch)
  }
  const fire = (delayMs?: number) => {
    for (const refetch of [...listeners]) refetch(delayMs)
  }
  return { source, fire, listeners }
}

const reatomResource = (fetch: () => Promise<number>, name: string) =>
  computed(async () => await wrap(fetch()), name).extend(
    withAsyncData({ initState: 0 }),
  )

// The queue and the fetch settle within a few microtask turns.
const settle = async () => {
  for (let i = 0; i < 10; i++) await Promise.resolve()
}
const flush = () => wrap(settle())

describe('withRefetchOn', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  test('refetches the connected resource on a signal with no delay', async () => {
    const signal = reatomSignal()
    const fetch = vi.fn(async () => 1)
    const resource = reatomResource(fetch, 'immediate').extend(
      withRefetchOn([signal.source]),
    )

    const off = resource.subscribe(() => {})
    await flush()
    expect(fetch).toHaveBeenCalledTimes(1)

    signal.fire()
    await flush()

    expect(fetch).toHaveBeenCalledTimes(2)
    off()
  })

  test('waits the delay a signal asks for', async () => {
    const signal = reatomSignal()
    const fetch = vi.fn(async () => 1)
    const resource = reatomResource(fetch, 'delayed').extend(
      withRefetchOn([signal.source]),
    )

    const off = resource.subscribe(() => {})
    await flush()

    signal.fire(300)
    vi.advanceTimersByTime(299)
    await flush()
    expect(fetch).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(1)
    await flush()
    expect(fetch).toHaveBeenCalledTimes(2)
    off()
  })

  test('collapses a burst into one refetch', async () => {
    const signal = reatomSignal()
    const fetch = vi.fn(async () => 1)
    const resource = reatomResource(fetch, 'burst').extend(
      withRefetchOn([signal.source]),
    )

    const off = resource.subscribe(() => {})
    await flush()

    for (let i = 0; i < 5; i++) {
      signal.fire(300)
      vi.advanceTimersByTime(150)
    }
    vi.advanceTimersByTime(300)
    await flush()

    expect(fetch).toHaveBeenCalledTimes(2)
    off()
  })

  test('collapses signals from different sources into one refetch, on the latest delay', async () => {
    const socket = reatomSignal()
    const focus = reatomSignal()
    const fetch = vi.fn(async () => 1)
    const resource = reatomResource(fetch, 'two-sources').extend(
      withRefetchOn([socket.source, focus.source]),
    )

    const off = resource.subscribe(() => {})
    await flush()

    focus.fire(2_000)
    vi.advanceTimersByTime(1_000)
    socket.fire(300)
    vi.advanceTimersByTime(300)
    await flush()
    expect(fetch).toHaveBeenCalledTimes(2)

    vi.advanceTimersByTime(2_000)
    await flush()
    expect(fetch).toHaveBeenCalledTimes(2)
    off()
  })

  test('unsubscribes every source on disconnect', async () => {
    const socket = reatomSignal()
    const focus = reatomSignal()
    const resource = reatomResource(async () => 1, 'disconnected').extend(
      withRefetchOn([socket.source, focus.source]),
    )

    const off = resource.subscribe(() => {})
    await flush()
    off()
    // A connection is torn down on a microtask, not inline with the unsubscribe.
    await flush()

    expect(socket.listeners.size).toBe(0)
    expect(focus.listeners.size).toBe(0)
  })

  // A disconnected resource doesn't fetch on retry anyway, so a bare refetch shows the drop.
  test('drops a refetch still waiting when the target disconnects', async () => {
    const signal = reatomSignal()
    const refetch = vi.fn()
    const target = atom(0, 'dropped').extend(
      withRefetchOn([signal.source], { refetch }),
    )

    const off = target.subscribe(() => {})
    await flush()

    signal.fire(300)
    off()
    await flush()
    vi.advanceTimersByTime(300)
    await flush()

    expect(refetch).not.toHaveBeenCalled()
  })

  test('runs the given refetch instead of retry', async () => {
    const signal = reatomSignal()
    const version = atom(0, 'version')
    version.extend(
      withRefetchOn([signal.source], {
        refetch: () => version.set((state) => state + 1),
      }),
    )

    const off = version.subscribe(() => {})
    await flush()
    signal.fire()
    await flush()

    expect(version()).toBe(1)
    off()
  })

  test('a failed refetch leaves the resource to show its error', async () => {
    const signal = reatomSignal()
    const fetch = vi.fn(async () => 1)
    const resource = reatomResource(fetch, 'failing').extend(
      withRefetchOn([signal.source]),
    )

    const off = resource.subscribe(() => {})
    await flush()

    fetch.mockRejectedValueOnce(new Error('offline'))
    signal.fire()
    await flush()

    expect(resource.error()).toEqual(new Error('offline'))
    off()
  })

  test('a failed source does not stop the others or their unsubscribe', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { source, listeners } = reatomSignal()
    const target = atom(0, 'target').extend(
      withRefetchOn(
        [
          () => {
            throw new Error('unavailable')
          },
          source,
        ],
        { refetch: () => {} },
      ),
    )

    const unsubscribe = target.subscribe()
    await wrap(Promise.resolve())
    expect(listeners.size).toBe(1)
    expect(consoleError).toHaveBeenCalledTimes(1)

    unsubscribe()
    await wrap(Promise.resolve())
    expect(listeners.size).toBe(0)
    consoleError.mockRestore()
  })
})
