import { atom, context } from '@reatom/core'
import { describe, expect, test } from 'test'

const counter = atom(0, 'counter')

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
