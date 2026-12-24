import {
  action,
  atom,
  context,
  effect,
  reatomArray,
  reatomLens,
  withChangeHook,
  withComputed,
  withInit,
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

import { withReset } from '../reset/with-reset'
import { withUndo } from './with-undo'

/** Lets the current tick end, so the next `set` is a new step. */
const tick = () => wrap(Promise.resolve())

describe('withUndo', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  test('undoes and redoes without a subscription', async () => {
    const counter = atom(0, 'counter').extend(withUndo())
    counter.set(1)
    await tick()
    counter.set(2)
    await tick()

    expect(counter.undo()).toBe(1)
    expect(counter.undo()).toBe(0)
    expect(counter()).toBe(0)
    expect(counter.redo()).toBe(1)
    expect(counter.redo()).toBe(2)
    expect(counter()).toBe(2)
  })

  test('does nothing without a step', async () => {
    const counter = atom(0, 'counter').extend(withUndo())

    expect(counter.undo()).toBe(0)
    expect(counter.redo()).toBe(0)
    counter.set(1)
    await tick()
    expect(counter.redo()).toBe(1)
    expect(counter.undo()).toBe(0)
    expect(counter.undo()).toBe(0)
    expect(counter.redo()).toBe(1)
  })

  test('tells when undo and redo are possible', async () => {
    const counter = atom(0, 'counter').extend(withUndo())
    const canUndo = subscribe(counter.canUndo)
    const canRedo = subscribe(counter.canRedo)

    counter.set(1)
    await tick()
    counter.undo()
    await tick()
    counter.redo()
    await tick()

    expect(canUndo.mock.calls).toEqual([[false], [true], [false], [true]])
    expect(canRedo.mock.calls).toEqual([[false], [true], [false]])
  })

  test('a new edit after an undo removes the redo steps', async () => {
    const counter = atom(0, 'counter').extend(withUndo())
    counter.set(1)
    await tick()
    counter.undo()
    counter.set(5)
    await tick()

    expect(counter.canRedo()).toBe(false)
    expect(counter.redo()).toBe(5)
    expect(counter.undo()).toBe(0)
  })

  test('several sets in one tick are one step', async () => {
    const list = atom<string[]>([], 'list').extend(withUndo())
    const addThree = action(() => {
      for (const item of ['a', 'b', 'c']) list.set((state) => [...state, item])
    }, 'addThree')

    addThree()
    expect(list()).toEqual(['a', 'b', 'c'])
    expect(list.undo()).toEqual([])
    expect(list.canUndo()).toBe(false)
    expect(list.redo()).toEqual(['a', 'b', 'c'])
  })

  test('a tick that ends at its first value is no step', async () => {
    const counter = atom(0, 'counter').extend(withUndo())
    counter.set(5)
    await tick()
    counter.set(1)
    counter.set(5)
    counter.set(6)
    await tick()
    counter.set(7)
    counter.set(6)
    await tick()

    expect(counter.undo()).toBe(5)
    expect(counter.undo()).toBe(0)
    expect(counter.canUndo()).toBe(false)
  })

  test('an edit without effect keeps the oldest step', async () => {
    const counter = atom(0, 'counter').extend(withUndo({ limit: 1 }))
    counter.set(1)
    await tick()
    counter.set(2)
    counter.set(1)
    await tick()

    expect(counter.undo()).toBe(0)
  })

  test('an edit without effect keeps the redo steps', async () => {
    const text = atom('', 'text').extend(withUndo({ groupMs: 500 }))
    text.set('a')
    await tick()
    text.undo()
    text.set('b')
    await tick()
    expect(text.canRedo()).toBe(false)
    text.set('')
    await tick()

    expect(text.redo()).toBe('a')
  })

  test('an equal value is no step and keeps the redo steps', async () => {
    const counter = atom(0, 'counter').extend(withUndo())
    counter.set(1)
    await tick()
    counter.undo()
    await tick()
    counter.set(0)
    await tick()

    expect(counter.canUndo()).toBe(false)
    expect(counter.redo()).toBe(1)
  })

  test('sets on both sides of an await are two steps', async () => {
    const text = atom('', 'text').extend(withUndo())
    const load = action(async () => {
      text.set('loading')
      await wrap(Promise.resolve())
      text.set('loaded')
    }, 'load')
    await wrap(load())

    expect(text.undo()).toBe('loading')
    expect(text.undo()).toBe('')
  })

  test('groupMs joins edits until they pause', async () => {
    const text = atom('', 'text').extend(withUndo({ groupMs: 500 }))
    const type = async (value: string, pauseMs: number) => {
      text.set(value)
      await wrap(vi.advanceTimersByTimeAsync(pauseMs))
    }
    await wrap(type('a', 499))
    await wrap(type('ab', 499))
    await wrap(type('abc', 500))
    await wrap(type('abc d', 499))
    await wrap(type('abc de', 100))

    expect(text.undo()).toBe('abc')
    expect(text.undo()).toBe('')
    expect(text.canUndo()).toBe(false)
  })

  test('an edit right after an undo starts its own step', async () => {
    const text = atom('', 'text').extend(withUndo({ groupMs: 500 }))
    text.set('a')
    await wrap(vi.advanceTimersByTimeAsync(500))
    text.set('ab')
    text.undo()
    text.set('ax')
    await tick()

    expect(text.undo()).toBe('a')
    expect(text.undo()).toBe('')
  })

  test('a group that ends at its first value does not join the step before', async () => {
    const text = atom('', 'text').extend(withUndo({ groupMs: 500 }))
    text.set('a')
    await wrap(vi.advanceTimersByTimeAsync(500))
    text.set('ab')
    await tick()
    text.set('a')
    await tick()
    text.set('ac')
    await tick()

    expect(text.undo()).toBe('a')
    expect(text.undo()).toBe('')
  })

  test('keeps the last `limit` steps', async () => {
    const counter = atom(0, 'counter').extend(withUndo({ limit: 2 }))
    for (const value of [1, 2, 3, 4]) {
      counter.set(value)
      await tick()
    }

    expect(counter.undo()).toBe(3)
    expect(counter.undo()).toBe(2)
    expect(counter.undo()).toBe(2)
    expect(counter.redo()).toBe(3)
    expect(counter.redo()).toBe(4)
  })

  test('a reset from outside is a step', async () => {
    const counter = atom(0, 'counter').extend(withReset(0), withUndo())
    counter.set(7)
    await tick()
    counter.reset()
    await tick()

    expect(counter.undo()).toBe(7)
    expect(counter.undo()).toBe(0)
  })

  test('clearHistory forgets the steps and keeps the value', async () => {
    const text = atom('', 'text').extend(withUndo({ groupMs: 500 }))
    text.set('draft')
    await tick()
    text.undo()
    text.set('from the server')
    text.clearHistory()

    expect(text()).toBe('from the server')
    expect(text.canUndo()).toBe(false)
    expect(text.canRedo()).toBe(false)

    text.set('edited')
    expect(text.undo()).toBe('from the server')
  })

  test('the first value is not a step, also from withInit', async () => {
    const before = atom(0, 'before').extend(withInit(10), withUndo())
    const after = atom(0, 'after').extend(withUndo(), withInit(10))
    const lazy = atom(() => 10, 'lazy').extend(withUndo())

    for (const counter of [before, after, lazy]) {
      counter.set(11)
      expect(counter.undo()).toBe(10)
      expect(counter.canUndo()).toBe(false)
    }
  })

  test('a derived change is not a step', async () => {
    const source = atom(1, 'source')
    const target = atom(0, 'target').extend(
      withComputed(() => source() * 10),
      withUndo(),
    )
    expect(target()).toBe(10)
    source.set(2)
    expect(target()).toBe(20)
    expect(target.canUndo()).toBe(false)

    target.set(21)
    expect(target.undo()).toBe(20)
  })

  test('a change hook that corrects the value stays in the step', async () => {
    const text = atom('', 'text').extend(
      withUndo(),
      withChangeHook((value) => text.set(value.trim())),
    )
    text.set(' a ')
    await tick()
    text.set(' a b ')
    await tick()

    expect(text()).toBe('a b')
    expect(text.undo()).toBe('a')
    await tick()
    expect(text.redo()).toBe('a b')
    await tick()
    expect(text.undo()).toBe('a')
    await tick()
    expect(text.undo()).toBe('')
  })

  test('a hook that changes the undone value makes a new step', async () => {
    const counter = atom(0, 'counter').extend(
      withUndo(),
      withChangeHook((value) => {
        if (value % 2 === 0) counter.set(value + 1)
      }),
    )
    counter.set(3)
    await tick()
    counter.undo()
    await tick()

    expect(counter()).toBe(1)
    expect(counter.canRedo()).toBe(false)
    expect(counter.undo()).toBe(0)
  })

  test('an effect sees the undone value', async () => {
    const counter = atom(0, 'counter').extend(withUndo())
    const seen: number[] = []
    effect(() => void seen.push(counter()))
    counter.set(1)
    await tick()
    counter.undo()
    await tick()

    expect(seen).toEqual([0, 1, 0])
  })

  test('a failed set is not a step, and the next set works', async () => {
    const counter = atom(-1, 'counter').extend(withUndo())
    counter.set(0)
    await tick()
    expect(() =>
      counter.set(() => {
        throw new Error('bad')
      }),
    ).toThrow('bad')
    counter.set(1)
    await tick()

    expect(counter.undo()).toBe(0)
    expect(counter.undo()).toBe(-1)
    expect(counter.canUndo()).toBe(false)
  })

  test('works with the methods of an array atom', async () => {
    const list = reatomArray(['a'], 'list').extend(withUndo())
    list.push('b')
    await tick()

    expect(list.undo()).toEqual(['a'])
    expect(list.redo()).toEqual(['a', 'b'])
  })

  test('keeps a function as a value', async () => {
    const one = () => 1
    const two = () => 2
    const callback = atom<{ run: () => number }['run']>(
      () => one,
      'callback',
    ).extend(withUndo())
    callback.set(() => two)
    await tick()

    expect(callback.undo()).toBe(one)
    expect(callback.redo()).toBe(two)
  })

  test('one atom with an object undoes several values together', async () => {
    const shape = atom({ x: 0, color: 'red' }, 'shape').extend(withUndo())
    const x = reatomLens(shape, 'x')
    const color = reatomLens(shape, 'color')

    x.set(10)
    color.set('blue')
    await tick()
    x.set(20)
    await tick()

    shape.undo()
    expect([x(), color()]).toEqual([10, 'blue'])
    shape.undo()
    expect([x(), color()]).toEqual([0, 'red'])
    shape.redo()
    expect([x(), color()]).toEqual([10, 'blue'])
  })

  test('does not see a change of an atom inside the value', async () => {
    const item = { done: atom(false, 'item.done') }
    const list = atom([item], 'list').extend(withUndo())
    item.done.set(true)
    await tick()

    expect(list.canUndo()).toBe(false)
  })

  test('two contexts have separate steps', () => {
    const counter = atom(0, 'counter').extend(withUndo({ groupMs: 500 }))
    counter.set(1)

    context.start(() => {
      expect(counter.canUndo()).toBe(false)
      counter.set(2)
      expect(counter.undo()).toBe(0)
      expect(counter.canUndo()).toBe(false)
    })
    expect(counter.undo()).toBe(0)
  })

  test('undo and redo work after a failed set', () => {
    const counter = atom(0, 'failed').extend(withUndo())
    const fail = () =>
      expect(() =>
        counter.set(() => {
          throw new Error('bad')
        }),
      ).toThrow('bad')

    counter.set(1)
    fail()
    expect(counter.undo()).toBe(0)
    fail()
    expect(counter.redo()).toBe(1)
    expect(counter()).toBe(1)
  })
})
