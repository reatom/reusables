import { atom, context, notify } from '@reatom/core'
import { afterEach, beforeEach, expect, test, vi } from 'test'
import { withEveryFrame } from './with-every-frame'

beforeEach(() =>
  vi.useFakeTimers({
    toFake: ['requestAnimationFrame', 'cancelAnimationFrame'],
  }),
)
afterEach(() => {
  vi.useRealTimers()
})

test('tracks replacement and detach without any subscribers', () => {
  const first = document.createElement('progress')
  const second = document.createElement('progress')
  const step = vi.fn()
  const node = atom<HTMLProgressElement | null>(null, 'node').extend(
    withEveryFrame(step),
  )
  node.set(first)
  notify()
  expect(step).not.toHaveBeenCalled()
  vi.advanceTimersToNextFrame()
  expect(step).toHaveBeenCalledWith(first, expect.any(Number))
  node.set(second)
  notify()
  vi.advanceTimersToNextFrame()
  expect(step).toHaveBeenLastCalledWith(second, expect.any(Number))
  node.set(null)
  notify()
  vi.advanceTimersToNextFrame()
  expect(step).toHaveBeenCalledTimes(2)
  expect(vi.getTimerCount()).toBe(0)
})

test('a step can detach itself', () => {
  const node = atom<HTMLElement | null>(null, 'node')
  const step = vi.fn(() => {
    node.set(null)
  })
  node.extend(withEveryFrame(step))
  node.set(document.createElement('div'))
  notify()
  vi.advanceTimersToNextFrame()
  notify()
  vi.advanceTimersToNextFrame()
  expect(step).toHaveBeenCalledTimes(1)
  expect(vi.getTimerCount()).toBe(0)
})

test('detaching in one context leaves the other loop running in its own frame', () => {
  const first = context.start(),
    second = context.start()
  const count = atom(0, 'count')
  const node = atom<HTMLElement | null>(null, 'node').extend(
    withEveryFrame(() => count.set((n) => n + 1)),
  )
  first.run(() => node.set(document.createElement('div')))
  first.run(notify)
  second.run(() => node.set(document.createElement('span')))
  second.run(notify)
  vi.advanceTimersToNextFrame()
  first.run(() => node.set(null))
  first.run(notify)
  vi.advanceTimersToNextFrame()
  expect(first.run(() => count())).toBe(1)
  expect(second.run(() => count())).toBe(2)
  second.run(() => node.set(null))
  second.run(notify)
})

test('resetting the context stops its frame loop', () => {
  const frame = context.start()
  const step = vi.fn()
  const node = atom<HTMLElement | null>(null, 'node').extend(
    withEveryFrame(step),
  )
  frame.run(() => node.set(document.createElement('div')))
  frame.run(notify)
  expect(vi.getTimerCount()).toBe(1)
  frame.run(() => context.reset())
  vi.advanceTimersToNextFrame()
  expect(step).not.toHaveBeenCalled()
  expect(vi.getTimerCount()).toBe(0)
})
