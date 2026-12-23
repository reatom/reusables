import { action, atom, computed, wrap } from '@reatom/core'
import { expect, test } from 'test'
import { record } from './trace'

test('reports calls, changed dependencies and both lanes on one clock', async () => {
  const count = atom(0, 'count')
  const double = computed(() => count() * 2, 'double')
  const setCount = action((n: number) => count.set(n), 'setCount')
  const stop = double.subscribe()
  const { begin, recent, updates } = record({
    View: () => null,
    trace: [setCount, double],
    time: { with: [double], without: [count] },
  })
  setCount(2)
  await wrap(Promise.resolve())
  expect(recent()).toEqual([])

  begin()
  setCount(3)
  await wrap(Promise.resolve())
  expect(recent().map((u) => u.cause)).toEqual([
    'setCount(3)',
    'count.set(3) → double',
  ])
  expect(updates().find((u) => u.target === count)?.cause).toBe(
    'setCount(3) → count.set(3)',
  )
  expect(updates().at(-1)?.value).toBe('6')
  stop()
  count.set(4)
  await wrap(Promise.resolve())
  expect(updates().at(-1)?.target).toBe(count)
  expect(recent()).toHaveLength(2)
})
