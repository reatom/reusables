import { abortVar, action, context, isAbort, noop, wrap } from '@reatom/core'
import { afterEach, beforeEach, describe, expect, test, vi } from 'test'

import { reatomClipboard } from './reatom-clipboard'

/** A clipboard where the test decides how each write ends. */
const mockClipboard = () => {
  const writes: Array<PromiseWithResolvers<void> & { text: string }> = []
  const writeText = vi.fn((text: string) => {
    const write = { text, ...Promise.withResolvers<void>() }
    writes.push(write)
    return write.promise
  })
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  })
  return { writes, writeText }
}

const wait = (ms: number) => wrap(vi.advanceTimersByTimeAsync(ms))

describe('reatomClipboard', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    vi.useRealTimers()
    // The mock is an own property that covers the one of the browser.
    Reflect.deleteProperty(navigator, 'clipboard')
  })

  test('starts the write in the call itself', () => {
    const { writeText } = mockClipboard()
    const clipboard = reatomClipboard({ name: 'clipboard' })

    void clipboard.copy('Hello')

    expect(writeText.mock.calls).toEqual([['Hello']])
    expect(clipboard()).toBe('idle')
  })

  test('shows "copied" after the write, for two seconds', async () => {
    const { writes } = mockClipboard()
    const clipboard = reatomClipboard({ name: 'clipboard' })

    void clipboard.copy('Hello')
    await wait(5000)
    expect(clipboard()).toBe('idle')

    writes[0]!.resolve()
    await wait(1999)
    expect(clipboard()).toBe('copied')
    await wait(1)
    expect(clipboard()).toBe('idle')
  })

  test('the promise ends with the write, not with the status', async () => {
    const { writes } = mockClipboard()
    const clipboard = reatomClipboard({ name: 'clipboard' })
    const promise = clipboard.copy('Hello')
    writes[0]!.resolve()

    await wrap(promise)
    expect(clipboard()).toBe('copied')
  })

  test('a second copy restarts the time', async () => {
    const { writes } = mockClipboard()
    const clipboard = reatomClipboard({ showMs: 1000, name: 'clipboard' })

    void clipboard.copy('one')
    writes[0]!.resolve()
    await wait(900)
    void clipboard.copy('two')
    writes[1]!.resolve()
    await wait(999)
    expect(clipboard()).toBe('copied')
    await wait(1)
    expect(clipboard()).toBe('idle')
  })

  test('shows "failed" and keeps the error until the next copy', async () => {
    const { writes } = mockClipboard()
    const clipboard = reatomClipboard({ showMs: 1000, name: 'clipboard' })
    const denied = new Error('Write permission denied')

    void clipboard.copy('one')
    writes[0]!.reject(denied)
    await wait(0)
    expect(clipboard()).toBe('failed')
    expect(clipboard.copy.error()).toBe(denied)

    await wait(1000)
    expect(clipboard()).toBe('idle')
    expect(clipboard.copy.error()).toBe(denied)

    void clipboard.copy('two')
    writes[1]!.resolve()
    await wait(0)
    expect(clipboard()).toBe('copied')
    expect(clipboard.copy.error()).toBe(undefined)
  })

  test('rejects for a caller that waits', async () => {
    const { writes } = mockClipboard()
    const clipboard = reatomClipboard({ name: 'clipboard' })
    const promise = clipboard.copy('one')
    writes[0]!.reject(new Error('denied'))

    await wrap(expect(promise).rejects.toThrow('denied'))
  })

  test('shows "failed" where the page has no clipboard', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    })
    const clipboard = reatomClipboard({ name: 'clipboard' })

    void clipboard.copy('Hello')
    await wait(0)

    expect(clipboard()).toBe('failed')
    expect(clipboard.copy.error()).toBeInstanceOf(TypeError)
  })

  test('shows the result of the last copy only', async () => {
    const { writes } = mockClipboard()
    const clipboard = reatomClipboard({ name: 'clipboard' })

    const first = clipboard.copy('slow').catch((error: unknown) => error)
    void clipboard.copy('fast')
    await wait(0)
    expect(clipboard()).toBe('idle')

    writes[1]!.resolve()
    await wait(0)
    expect(clipboard()).toBe('copied')

    writes[0]!.reject(new Error('late'))
    await wait(0)
    expect(clipboard()).toBe('copied')
    expect(clipboard.copy.error()).toBe(undefined)
    expect(isAbort(await wrap(first))).toBe(true)
  })

  test.each(['copied', 'failed'])(
    'ends the time of "%s" while the next write waits',
    async (result) => {
      const { writes } = mockClipboard()
      const clipboard = reatomClipboard({ showMs: 1000, name: 'clipboard' })
      void clipboard.copy('one')
      if (result === 'copied') writes[0]!.resolve()
      else writes[0]!.reject(new Error('denied'))
      await wait(500)
      void clipboard.copy('two')
      await wait(499)
      expect(clipboard()).toBe(result)
      await wait(1)
      expect(clipboard()).toBe('idle')

      writes[1]!.resolve()
      await wait(999)
      expect(clipboard()).toBe('copied')
    },
  )

  test.each([
    ['during the write', 0],
    ['while the result shows', 500],
  ])('goes on when its owner is aborted %s', async (_when, abortAt) => {
    const { writes } = mockClipboard()
    const clipboard = reatomClipboard({ showMs: 1000, name: 'clipboard' })
    const menu = abortVar.createAndRun(async () => {
      void clipboard.copy('Hello')
      await wrap(new Promise(noop))
    })
    menu.catch(noop)

    if (abortAt === 0) menu.controller.abort('closed')
    writes[0]!.resolve()
    await wait(abortAt)
    menu.controller.abort('closed')
    await wait(0)
    expect(clipboard()).toBe('copied')

    await wait(1000)
    expect(clipboard()).toBe('idle')
  })

  test('works from an action', async () => {
    const { writes } = mockClipboard()
    const clipboard = reatomClipboard({ name: 'clipboard' })
    const share = action(() => clipboard.copy('link'), 'share')
    void share()
    writes[0]!.resolve()
    await wait(0)

    expect(writes[0]!.text).toBe('link')
    expect(clipboard()).toBe('copied')
  })

  test('two contexts have separate states', async () => {
    const { writes } = mockClipboard()
    const clipboard = reatomClipboard({ name: 'clipboard' })
    void clipboard.copy('Hello')
    writes[0]!.resolve()
    await wait(0)

    expect(clipboard()).toBe('copied')
    context.start(() => expect(clipboard()).toBe('idle'))
  })
})
