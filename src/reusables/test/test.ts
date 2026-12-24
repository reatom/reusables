import {
  type Mock,
  type TestContext,
  type TestOptions,
  test as viTest,
  vi,
  beforeAll,
} from 'vitest'

import type { Action, AtomLike, Unsubscribe } from '@reatom/core'
import {
  addCallHook,
  clearStack,
  context,
  isAction,
  noop,
  notify,
  top,
} from '@reatom/core'

beforeAll(() => {
  clearStack()
})

/**
 * Silences unhandled errors in Reatom's queues to prevent console noise during
 * tests that intentionally check for errors. This function overrides the
 * default queue push behavior to catch and ignore any errors thrown within
 * queue callbacks.
 *
 * @example
 *   import { test, silentQueuesErrors } from 'test'
 *
 *   test('handles errors silently', () => {
 *     silentQueuesErrors()
 *     // Now errors in Reatom queues won't log to console
 *   })
 */
export const silentQueuesErrors = () => {
  top().root.pushQueue = function pushQueue(cb, queue) {
    this[queue].push(async () => {
      try {
        await cb()
      } catch {
        // nothing
      }
    })
  }
}

/**
 * Enhanced version of Vitest's test function that automatically wraps test
 * callbacks in Reatom's context to ensure proper atom tracking and execution
 * within Reatom's reactive system.
 *
 * This wrapper preserves all functionality from Vitest while adding
 * Reatom-specific context handling, which prevents "missed context" errors when
 * testing Reatom atoms and actions.
 *
 * `test.each`, `test.only`, `test.skip` and `test.todo` work too. For other
 * Vitest methods use the `viTest` export.
 *
 * @example
 *   import { test, expect } from 'test'
 *   import { atom } from '@reatom/core'
 *
 *   test('atom updates correctly', () => {
 *     const counter = atom(0, 'counter')
 *     counter.set(5)
 *     expect(counter()).toBe(5)
 *   })
 *
 * @param name - The name of the test case
 * @param fn - The test function to execute within Reatom context
 * @returns The result of the Vitest test execution
 */
type TestFn<Args extends unknown[] = []> = (
  ...args: Args
) => void | Promise<void>

const inContext =
  <Args extends unknown[]>(name: string, fn: TestFn<Args>) =>
  (...args: Args) => {
    const run = () => fn(...args)
    Reflect.defineProperty(run, 'name', { value: name })
    return context.start(run)
  }

type Options = TestOptions

type TestCallback = (context: TestContext) => unknown

interface TestCall {
  (name: string, fn?: TestCallback, options?: number | Options): void
  (name: string, options: Options, fn?: TestCallback): void
}

interface Test extends TestCall {
  only: TestCall
  skip: TestCall
  todo: typeof viTest.todo
  each: typeof viTest.each
}

// Vitest accepts the options, or a timeout, before or after the callback.
const define =
  (run: (...args: any[]) => void, hasCases = false) =>
  (name: string, first: TestFn<any[]> | Options, second?: unknown) => {
    const isFirst = typeof first === 'function'
    const handler = (isFirst ? first : second) as TestFn<any[]>
    const fn = inContext(name, handler)
    // Vitest passes its test context to a callback with a parameter.
    const callback = hasCases
      ? fn
      : handler?.length
        ? (ctx: TestContext) => fn(ctx)
        : () => fn()
    if (isFirst) run(name, callback, second)
    else run(name, first, callback)
  }

const test: Test = Object.assign(define(viTest) as TestCall, {
  only: define(viTest.only) as TestCall,
  skip: define(viTest.skip) as TestCall,
  todo: viTest.todo,
  // An array of cases, or a table in a template.
  each: ((...cases: Parameters<typeof viTest.each>) =>
    define(viTest.each(...cases), true)) as typeof viTest.each,
})

export { test, viTest, notify }

/**
 * Creates a mock subscriber for an atom or action that tracks all updates using
 * Vitest's mock functionality.
 *
 * For atoms, the mock is called with the state at once, and then with the last
 * state of each tick. For actions, the mock is called with the params of each
 * call and returns the payload of the action.
 *
 * Updates come at the end of the tick. Call `notify()` to get them now.
 *
 * @example
 *   import { test, expect, notify, subscribe } from 'test'
 *   import { atom, action } from '@reatom/core'
 *
 *   test('subscribe captures atom updates', () => {
 *     const counter = atom(0, 'counter')
 *     const sub = subscribe(counter)
 *
 *     counter.set(1)
 *     counter.set(2)
 *     notify()
 *
 *     expect(sub).toHaveBeenCalledTimes(2) // The initial state and the last one
 *     expect(sub).toHaveBeenLastCalledWith(2)
 *
 *     sub.unsubscribe()
 *   })
 *
 * @example
 *   test('subscribe captures action calls', () => {
 *     const doSomething = action((x: number) => x * 2, 'doSomething')
 *     const sub = subscribe(doSomething)
 *
 *     doSomething(5)
 *     notify()
 *
 *     expect(sub).toHaveBeenCalledWith(5)
 *     expect(sub).toHaveLastReturnedWith(10)
 *
 *     sub.unsubscribe()
 *   })
 */
export function subscribe<Params extends any[], Payload>(
  target: Action<Params, Payload>,
  cb?: (...params: Params) => Payload,
): Mock<(...params: Params) => Payload> & { unsubscribe: Unsubscribe }
export function subscribe<State, T extends (state: State) => any>(
  target: AtomLike<State>,
  cb?: T,
): Mock<T> & { unsubscribe: Unsubscribe }
export function subscribe(
  target: AtomLike,
  cb: (...args: any[]) => any = noop,
): Mock & { unsubscribe: Unsubscribe } {
  const mock = vi.fn(cb)

  if (isAction(target)) {
    const root = context()
    let isActive = true
    // Not a callback of `subscribe`: core repeats all calls of a tick to it
    // for each call.
    const removeHook = addCallHook(target, (payload, params) => {
      // The hook sees the calls of all contexts, and an old core keeps it after
      // its removal.
      if (!isActive || context() !== root) return
      mock.mockImplementationOnce((...args) => {
        cb(...args)
        return payload
      })
      mock(...params)
    })
    const disconnect = target.subscribe()
    const unsubscribe = () => {
      isActive = false
      removeHook()
      disconnect()
    }
    return Object.assign(mock, { unsubscribe })
  }

  const unsubscribe = target.subscribe(mock as any)
  return Object.assign(mock, { unsubscribe })
}

/**
 * Re-exports from Vitest for convenient testing.
 *
 * These exports provide all standard Vitest testing utilities while ensuring
 * compatibility with Reatom's testing utilities defined in this file.
 */
export {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  expectTypeOf,
  vi,
} from 'vitest'

/**
 * Re-exports all type definitions from Vitest.
 *
 * This ensures that Vitest types are available when importing from 'test'.
 */
export type * from 'vitest'
