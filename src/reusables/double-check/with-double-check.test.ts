import { abortVar, action, withAsync, wrap } from '@reatom/core'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  subscribe,
  test,
  vi,
} from 'test'

import { withDoubleCheck } from './with-double-check'

const wait = (ms: number) => wrap(vi.advanceTimersByTimeAsync(ms))

const reatomRemove = (options?: { timeoutMs?: number }) => {
  const removed: string[] = []
  const remove = action((id: string) => {
    removed.push(id)
    return `removed ${id}`
  }, 'remove').extend(withDoubleCheck(options))
  return { remove, removed }
}

describe('withDoubleCheck', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  test('asks on the first press and calls on the second', () => {
    const { remove, removed } = reatomRemove()

    expect(remove.press('a')).toBe(undefined)
    expect(remove.asking()).toEqual(['a'])
    expect(removed).toEqual([])

    expect(remove.press('a')).toBe('removed a')
    expect(remove.asking()).toBe(null)
    expect(removed).toEqual(['a'])
  })

  test('works for an action without params', () => {
    const run = vi.fn()
    const reset = action(() => run(), 'reset').extend(withDoubleCheck())

    reset.press()
    expect(reset.asking()).toEqual([])
    expect(run).not.toHaveBeenCalled()
    reset.press()
    expect(run).toHaveBeenCalledTimes(1)
  })

  test('other params are a new question', () => {
    const { remove, removed } = reatomRemove()

    remove.press('a')
    remove.press('b')
    expect(removed).toEqual([])
    expect(remove.asking()).toEqual(['b'])
    remove.press('b')
    expect(removed).toEqual(['b'])
  })

  test('stops asking after the timeout', async () => {
    const { remove, removed } = reatomRemove({ timeoutMs: 1000 })
    const asking = subscribe(remove.asking)

    remove.press('a')
    await wait(999)
    expect(remove.asking()).toEqual(['a'])
    await wait(1)
    expect(remove.asking()).toBe(null)
    expect(asking.mock.calls).toEqual([[null], [['a']], [null]])

    remove.press('a')
    expect(removed).toEqual([])
  })

  test('each question has its full timeout', async () => {
    const { remove } = reatomRemove({ timeoutMs: 1000 })

    remove.press('a')
    await wait(900)
    remove.cancel()
    remove.press('a')
    await wait(900)
    expect(remove.asking()).toEqual(['a'])
    await wait(100)
    expect(remove.asking()).toBe(null)
  })

  test('Infinity keeps the question', async () => {
    const { remove } = reatomRemove({ timeoutMs: Infinity })

    remove.press('a')
    await wait(2 ** 31)
    expect(remove.asking()).toEqual(['a'])
  })

  test('cancel drops the question', () => {
    const { remove, removed } = reatomRemove()

    remove.press('a')
    remove.cancel()
    expect(remove.asking()).toBe(null)
    remove.press('a')
    expect(removed).toEqual([])
  })

  test('the question ends also when the page that asked is left', async () => {
    const { remove } = reatomRemove({ timeoutMs: 1000 })
    const page = action(() => {
      const controller = abortVar.set()
      remove.press('a')
      controller.abort('left')
    }, 'page')

    page()
    await wait(1000)
    expect(remove.asking()).toBe(null)
  })

  test('returns the promise of an async action', async () => {
    const save = action(async (id: string) => `saved ${id}`, 'save').extend(
      withAsync(),
      withDoubleCheck(),
    )

    save.press('a')
    expect(await wrap(save.press('a'))).toBe('saved a')
  })

  test('a direct call does not ask', () => {
    const { remove, removed } = reatomRemove()

    remove('a')
    expect(removed).toEqual(['a'])
  })
})
