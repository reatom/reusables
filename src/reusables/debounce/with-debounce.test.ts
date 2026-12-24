import {
  abortVar,
  action,
  atom,
  context,
  effect,
  isAbort,
  isConnected,
  noop,
  sleep,
  withAbort,
  withAsync,
  withCallHook,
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

import { withDebounce } from './with-debounce'

const wait = (ms: number) => wrap(vi.advanceTimersByTimeAsync(ms))

/** A save that takes `saveMs` and logs its start and end. */
const reatomSave = ({ saveMs = 0, failOn = '' } = {}) => {
  const log: string[] = []
  const save = action(async (text: string) => {
    log.push(`start ${text}`)
    await wrap(sleep(saveMs))
    if (text === failOn) {
      log.push(`fail ${text}`)
      throw new Error(`no ${text}`)
    }
    log.push(`end ${text}`)
    return `saved ${text}`
  }, 'save').extend(withAsync(), withDebounce(100))
  return { save, log }
}

describe('withDebounce', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  test('calls once with the last params after the calls stop', async () => {
    const { save, log } = reatomSave()
    for (const text of ['a', 'ab', 'abc']) {
      save.schedule(text)
      await wait(99)
    }
    expect(log).toEqual([])

    await wait(1)
    expect(log).toEqual(['start abc'])
    await wait(1000)
    expect(log).toEqual(['start abc', 'end abc'])
  })

  test('tells when a call is scheduled', async () => {
    const { save } = reatomSave({ saveMs: 50 })
    const isScheduled = subscribe(save.isScheduled)

    save.schedule('a')
    await wait(100)
    expect(save.pending()).toBe(1)
    await wait(1000)

    expect(isScheduled.mock.calls).toEqual([[false], [true], [false]])
  })

  test('flush calls at once and returns the promise', async () => {
    const { save, log } = reatomSave({ saveMs: 50 })
    save.schedule('a')
    const promise = save.flush()

    // In the same tick: a request can still start while the page closes.
    expect(log).toEqual(['start a'])
    expect(save.isScheduled()).toBe(false)
    await wait(50)
    expect(await wrap(promise)).toBe('saved a')

    await wait(1000)
    expect(log).toEqual(['start a', 'end a'])
  })

  test('flush without a call resolves to undefined', async () => {
    const { save, log } = reatomSave()

    expect(await wrap(save.flush())).toBe(undefined)
    expect(log).toEqual([])
  })

  test('flush waits for a call that runs, then makes the scheduled one', async () => {
    const { save, log } = reatomSave({ saveMs: 500 })
    save.schedule('a')
    await wait(100)
    save.schedule('b')
    const promise = save.flush()
    save.schedule('c')
    await wait(499)
    expect(log).toEqual(['start a'])

    await wait(501)
    expect(await wrap(promise)).toBe('saved c')
    expect(log).toEqual(['start a', 'end a', 'start c', 'end c'])
    await wait(1000)
    expect(log).toHaveLength(4)
  })

  test('flush returns the promise of a call that already runs', async () => {
    const { save, log } = reatomSave({ saveMs: 500, failOn: 'bad' })
    save.schedule('bad')
    await wait(100)
    const promise = save.flush()
    promise.catch(noop)
    await wait(500)

    await wrap(expect(promise).rejects.toThrow('no bad'))
    expect(log).toEqual(['start bad', 'fail bad'])
  })

  test('flush does not hurry a call that is scheduled after it', async () => {
    const { save, log } = reatomSave({ saveMs: 50 })
    save.schedule('a')
    await wait(100)
    void save.flush()
    save.schedule('b')
    await wait(99)
    expect(log).toEqual(['start a', 'end a'])

    await wait(1)
    expect(log).toEqual(['start a', 'end a', 'start b'])
  })

  test('a cancelled flush does not hurry a later call', async () => {
    const { save, log } = reatomSave({ saveMs: 15 })
    void save('1')
    save.schedule('2')
    const promise = save.flush()
    save.cancel()
    save.schedule('3')
    await wait(99)
    expect(log).toEqual(['start 1', 'end 1'])
    expect(await wrap(promise)).toBe('saved 1')

    await wait(1)
    expect(log).toEqual(['start 1', 'end 1', 'start 3'])
  })

  test('a schedule during a waiting flush starts a new delay', async () => {
    const { save, log } = reatomSave({ saveMs: 15 })
    void save('1')
    save.schedule('2')
    const promise = save.flush()
    save.schedule('3')
    await wait(99)
    expect(log).toEqual(['start 1', 'end 1'])

    await wait(16)
    expect(log).toEqual(['start 1', 'end 1', 'start 3', 'end 3'])
    expect(await wrap(promise)).toBe('saved 3')
  })

  test('replaced calls do not wait for the running call', async () => {
    const { save } = reatomSave({ saveMs: 100_000 })
    void save('1')
    await wait(0)
    for (let i = 0; i < 100; i++) {
      save.schedule(`${i}`)
      await wait(100)
    }
    save.cancel()
    await wait(100)

    expect(isConnected(save.pending)).toBe(false)
  })

  test('two flushes together make one call', async () => {
    const { save, log } = reatomSave({ saveMs: 500 })
    save.schedule('a')
    await wait(100)
    save.schedule('b')
    const promises = [save.flush(), save.flush()]
    await wait(1000)

    expect(await wrap(Promise.all(promises))).toEqual(['saved b', 'saved b'])
    expect(log).toEqual(['start a', 'end a', 'start b', 'end b'])
  })

  test('a delay that ends during a call waits for it', async () => {
    const { save, log } = reatomSave({ saveMs: 500 })
    save.schedule('a')
    await wait(100)
    save.schedule('b')
    await wait(499)
    expect(log).toEqual(['start a'])

    await wait(501)
    expect(log).toEqual(['start a', 'end a', 'start b', 'end b'])
  })

  test('still waits for a pause after a long call', async () => {
    const { save, log } = reatomSave({ saveMs: 500 })
    save.schedule('a')
    await wait(100)
    save.schedule('b')
    await wait(450)
    save.schedule('bc')
    // The first call ends here. 'b' waited for it, but 'bc' is newer.
    await wait(99)
    expect(log).toEqual(['start a', 'end a'])

    await wait(1)
    expect(log).toEqual(['start a', 'end a', 'start bc'])
  })

  test('a failed call does not stop the next one', async () => {
    const { save, log } = reatomSave({ saveMs: 500, failOn: 'a' })
    save.schedule('a')
    await wait(100)
    save.schedule('b')
    await wait(500)
    expect(log).toEqual(['start a', 'fail a', 'start b'])

    await wait(500)
    expect(log).toEqual(['start a', 'fail a', 'start b', 'end b'])
    expect(save.error()).toBe(undefined)
  })

  test('a failed call is not made again', async () => {
    const { save, log } = reatomSave({ failOn: 'a' })
    save.schedule('a')
    await wait(1000)

    expect(save.error()?.message).toBe('no a')
    expect(save.isScheduled()).toBe(false)
    expect(log).toEqual(['start a', 'fail a'])
    await wrap(expect(save.flush()).rejects.toThrow('no a'))
    expect(log).toHaveLength(2)
  })

  test('cancel drops the scheduled call and not the one that runs', async () => {
    const { save, log } = reatomSave({ saveMs: 500 })
    save.schedule('a')
    await wait(100)
    save.schedule('b')
    save.cancel()
    expect(save.isScheduled()).toBe(false)
    await wait(2000)

    expect(log).toEqual(['start a', 'end a'])
  })

  test('a direct call replaces the scheduled one', async () => {
    const { save, log } = reatomSave()
    save.schedule('old')
    await wait(50)
    void save('new')
    expect(save.isScheduled()).toBe(false)
    await wait(1000)

    expect(log).toEqual(['start new', 'end new'])
  })

  test('a scheduled call waits for a direct call', async () => {
    const { save, log } = reatomSave({ saveMs: 500 })
    void save('direct')
    save.schedule('b')
    const promise = save.flush()
    expect(log).toEqual(['start direct'])
    await wait(1000)

    expect(log).toEqual(['start direct', 'end direct', 'start b', 'end b'])
    expect(await wrap(promise)).toBe('saved b')
  })

  test('flush waits for all direct calls', async () => {
    const log: string[] = []
    const save = action(async (ms: number) => {
      log.push(`start ${ms}`)
      await wrap(sleep(ms))
      log.push(`end ${ms}`)
    }, 'save').extend(withAsync(), withDebounce<[number], void>(100))
    void save(500)
    void save(200)
    save.schedule(1)
    void save.flush()
    await wait(1000)

    expect(log.slice(0, 5)).toEqual([
      'start 500',
      'start 200',
      'end 200',
      'end 500',
      'start 1',
    ])
  })

  test('a direct call starts at once, also during another call', async () => {
    const { save, log } = reatomSave({ saveMs: 500 })
    save.schedule('a')
    await wait(100)
    void save('direct')

    expect(log).toEqual(['start a', 'start direct'])
  })

  test('the action can schedule itself again', async () => {
    const log: string[] = []
    const online = atom(false, 'online')
    const save = action(async (text: string): Promise<void> => {
      if (!online()) return void save.schedule(text)
      log.push(text)
    }, 'save').extend(withAsync(), withDebounce<[string], void>(100))

    save.schedule('a')
    await wait(350)
    online.set(true)
    await wait(100)

    expect(log).toEqual(['a'])
  })

  test('makes the call after its owner is aborted', async () => {
    const { save, log } = reatomSave({ saveMs: 50 })
    const page = abortVar.createAndRun(async () => {
      save.schedule('last edit')
      await wrap(new Promise(noop))
    })
    page.catch(noop)
    await wait(10)
    page.controller.abort('left')
    await wait(1000)

    expect(log).toEqual(['start last edit', 'end last edit'])
  })

  test('finishes a call that runs when its owner is aborted', async () => {
    const { save, log } = reatomSave({ saveMs: 500 })
    const page = abortVar.createAndRun(async () => {
      save.schedule('a')
      save.flush()
      save.schedule('b')
      save.flush()
      await wrap(new Promise(noop))
    })
    page.catch(noop)
    await wait(10)
    page.controller.abort('left')
    await wait(2000)

    expect(log).toEqual(['start a', 'end a', 'start b', 'end b'])
  })

  test('collapses the calls of an effect that runs again', async () => {
    const { save, log } = reatomSave()
    const text = atom('a', 'text')
    effect(() => save.schedule(text()), 'autosave')
    await wait(50)
    text.set('ab')
    await wait(50)
    text.set('abc')
    await wait(1000)

    expect(log).toEqual(['start abc', 'end abc'])
  })

  test('works with withAbort on both sides', async () => {
    const log: string[] = []
    const body = async (text: string) => {
      await wrap(sleep(500))
      log.push(text)
    }
    const inside = action(body, 'inside').extend(
      withAbort(),
      withAsync(),
      withDebounce<[string], void>(100),
    )
    const outside = action(body, 'outside').extend(
      withAsync(),
      withDebounce<[string], void>(100),
      withAbort(),
    )
    for (const save of [inside, outside]) {
      log.length = 0
      save.schedule('a')
      await wait(100)
      save.schedule('b')
      await wait(1500)
      expect(log).toEqual(['a', 'b'])

      save.schedule('c')
      const promise = save.flush().catch((error: unknown) => error)
      save.abort()
      await wait(1000)
      expect(isAbort(await wrap(promise))).toBe(true)
      expect(log).toEqual(['a', 'b'])
    }
  })

  test('flush ends on an abort that the action itself does not see', async () => {
    const save = action(async (_text: string) => {
      await sleep(500)
    }, 'save').extend(
      withAsync(),
      withDebounce<[string], void>(100),
      withAbort(),
    )
    save.schedule('a')
    const ended = vi.fn()
    save.flush().catch(ended)
    save.abort()
    await wait(0)

    expect(ended).toHaveBeenCalledTimes(1)
  })

  test('two contexts have separate calls', async () => {
    const { save, log } = reatomSave()
    save.schedule('one')
    await context.start(async () => {
      expect(save.isScheduled()).toBe(false)
      save.schedule('two')
      save.cancel()
      await wait(1000)
    })

    expect(log).toEqual(['start one', 'end one'])
  })

  test('flush rejects when the action throws before its promise', async () => {
    const save = action((text: string) => {
      if (text === 'bad') throw new Error('bad')
      return sleep(10).then(() => text)
    }, 'save').extend(withAsync(), withDebounce(100))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})

    void save('good')
    save.schedule('bad')
    const flushed = expect(save.flush()).rejects.toThrow('bad')
    await wait(1000)
    await wrap(flushed)

    await wrap(expect(save.flush()).rejects.toThrow('bad'))
    vi.restoreAllMocks()
  })

  test('error has a throw that comes before the promise', async () => {
    const save = action((text: string) => {
      if (!text) throw new Error('empty')
      return Promise.resolve(text)
    }, 'save').extend(withAsync(), withDebounce(100))

    save.schedule('')
    await wait(500)
    expect(save.error()?.message).toBe('empty')

    save.schedule('a')
    await wait(500)
    expect(save.error()).toBe(undefined)
  })

  test('a throw before the promise uses parseError and onReject', async () => {
    const save = action((text: string) => {
      if (!text) throw new Error('empty')
      return Promise.resolve(text)
    }, 'save').extend(
      withAsync({ parseError: () => new Error('parsed') }),
      withDebounce(100),
    )
    const rejected = vi.fn()
    save.onReject.extend(withCallHook(({ params }) => rejected(params)))

    save.schedule('')
    await wait(500)

    expect(save.error()?.message).toBe('parsed')
    expect(save.pending()).toBe(0)
    expect(rejected.mock.calls).toEqual([[['']]])
  })
})
