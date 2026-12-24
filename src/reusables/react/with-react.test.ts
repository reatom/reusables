import { action, atom, computed, context, withParams } from '@reatom/core'
import { act, createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { beforeEach, describe, expect, expectTypeOf, test } from 'vitest'

import { withReact, type AtomSetter } from './with-react'

beforeEach(() => {
  context.reset()
})

describe('withReact', () => {
  test('adds .useReact to atom', () => {
    const count = atom(0, 'count').extend(withReact())

    expect(count.useReact).toBeDefined()
    expect(typeof count.useReact).toBe('function')
  })

  test('adds .useReact to action', () => {
    const increment = action(() => 1, 'increment').extend(withReact())

    expect(increment.useReact).toBeDefined()
    expect(typeof increment.useReact).toBe('function')
  })

  test('works inside react act', () => {
    const count = atom(0, 'count').extend(withReact())
    const increment = action(() => count.set(count() + 1), 'increment').extend(
      withReact(),
    )
    let renderedValue = ''
    const App = () => {
      const [value] = count.useReact()
      const onClick = increment.useReact()
      renderedValue = String(value)
      return createElement('button', { onClick }, renderedValue)
    }

    act(() => {
      renderToString(createElement(App))
    })

    expect(renderedValue).toBe('0')
  })

  test('a computed has no setter, and an atom takes an updater', () => {
    const count = atom(1, 'count').extend(withReact())
    const double = computed(() => count() * 2, 'double').extend(withReact())
    let setters: unknown[] = []
    const App = () => {
      const [, set] = count.useReact()
      setters = [set, double.useReact()[1]]
      return null
    }
    renderToString(createElement(App))

    expect(setters).toEqual([expect.any(Function), undefined])
    ;(setters[0] as ReturnType<typeof count.useReact>[1])((value) => value + 1)
    expect(count()).toBe(2)
  })

  test('types', () => {
    const count = atom(0, 'count').extend(withReact())
    const double = computed(() => count() * 2, 'double').extend(withReact())
    const add = action((value: number) => value, 'add').extend(withReact())

    expectTypeOf(count.useReact).returns.toEqualTypeOf<
      [state: number, set: AtomSetter<number, [newState: number]>]
    >()
    count.extend((target) => {
      // @ts-expect-error The setter takes a number or an updater.
      ;() => target.useReact()[1]('1')
      return target
    })
    const parsed = atom(0, 'parsed')
      .extend(withParams((text: string) => Number(text)))
      .extend(withReact())
    ;() => parsed.useReact()[1]('4')
    // @ts-expect-error `withParams` would get the updater as its text.
    ;() => parsed.useReact()[1]((value) => value + 1)
    const wide = atom<unknown>(0, 'wide').extend(withReact())
    ;() =>
      wide.useReact()[1]((value) => {
        expectTypeOf(value).toBeUnknown()
        return value
      })
    expectTypeOf(double.useReact).returns.toEqualTypeOf<
      [state: number, set: undefined]
    >()
    expectTypeOf(add.useReact).returns.toEqualTypeOf<
      (value: number) => number
    >()
  })
})
