import { action, atom, context } from '@reatom/core'
import { describe, expect, notify, subscribe, test } from 'test'

const counter = atom(0, 'counter')

describe('subscribe', () => {
  test('gives the params and the payload of each action call', () => {
    const double = action((x: number) => x * 2, 'double')
    const seen: number[] = []
    const sub = subscribe(double, (x) => seen.push(x))

    double(5)
    double(10)
    notify()

    expect(sub.mock.calls).toEqual([[5], [10]])
    expect(sub.mock.results.map(({ value }) => value)).toEqual([10, 20])
    expect(seen).toEqual([5, 10])

    sub.unsubscribe()
    double(1)
    notify()
    expect(sub).toHaveBeenCalledTimes(2)
  })

  test('gives the last state of a tick', () => {
    const sub = subscribe(counter)

    counter.set(1)
    counter.set(2)
    notify()

    expect(sub.mock.calls).toEqual([[0], [2]])
  })
})

describe('test', () => {
  test.each([1, 2])('runs case %i in its own context', (value) => {
    expect(counter()).toBe(0)
    counter.set(value)
    expect(counter()).toBe(value)
  })

  test.each([
    ['a', 1],
    ['b', 2],
  ])('spreads the case %s', (name, value) => {
    expect([typeof name, typeof value]).toEqual(['string', 'number'])
    expect(context()).toBeDefined()
  })

  test.skip('does not run a skipped test', () => {
    expect(true).toBe(false)
  })

  test.each`
    a    | sum
    ${1} | ${2}
    ${2} | ${4}
  `('reads the table: $a and $a is $sum', ({ a, sum }) => {
    expect(a + a).toBe(sum)
    expect(context()).toBeDefined()
  })

  test(
    'passes the test context after options',
    { timeout: 300 },
    ({ expect }) => {
      expect(counter()).toBe(0)
    },
  )
})
