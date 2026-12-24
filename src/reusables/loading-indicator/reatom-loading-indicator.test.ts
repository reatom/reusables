import { atom, noop, wrap } from '@reatom/core'
import { afterEach, beforeEach, expect, test, vi } from 'test'
import { reatomLoadingIndicator } from './reatom-loading-indicator'

beforeEach(() =>
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }),
)
afterEach(() => {
  vi.useRealTimers()
})
const advance = (ms: number) => wrap(vi.advanceTimersByTimeAsync(ms))

test('a short request never shows the indicator', async () => {
  const loading = atom(false, 'loading')
  const shown = reatomLoadingIndicator(loading)
  const seen: boolean[] = []
  const stop = shown.subscribe((v) => seen.push(v))
  loading.set(true)
  await advance(299)
  loading.set(false)
  await advance(2000)
  expect(seen).toEqual([false])
  stop()
})

test('starts the minimum time when shown and cancels a stale hide', async () => {
  const loading = atom(true, 'loading')
  const shown = reatomLoadingIndicator(loading, {
    delayMs: 100,
    minVisibleMs: 400,
  })
  const stop = shown.subscribe(noop)
  await advance(99)
  expect(shown()).toBe(false)
  await advance(1)
  expect(shown()).toBe(true)
  loading.set(false)
  await advance(200)
  loading.set(true)
  await advance(300)
  expect(shown()).toBe(true)
  loading.set(false)
  await advance(0)
  expect(shown()).toBe(false)
  stop()
})

test('a zero delay still honors the minimum time', async () => {
  const loading = atom(true, 'loading')
  const shown = reatomLoadingIndicator(loading, { delayMs: 0 })
  const stop = shown.subscribe(noop)
  await advance(100)
  loading.set(false)
  await advance(699)
  expect(shown()).toBe(true)
  await advance(1)
  expect(shown()).toBe(false)
  stop()
})

test('only the last unsubscribe resets the indicator and cancels its timer', async () => {
  const loading = atom(true, 'loading')
  const shown = reatomLoadingIndicator(loading)
  const first = shown.subscribe(noop)
  const last = shown.subscribe(() => {})
  await advance(300)
  first()
  expect(shown()).toBe(true)
  last()
  await advance(0)
  expect(shown()).toBe(false)
  const stop = shown.subscribe(noop)
  await advance(100)
  stop()
  await advance(1000)
  expect(shown()).toBe(false)
})
