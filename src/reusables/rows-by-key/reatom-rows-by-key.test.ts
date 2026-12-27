import { atom, context, isConnected, notify } from '@reatom/core'
import { expect, test, vi } from 'test'
import { reatomRowsByKey } from './reatom-rows-by-key'

const pear = { id: 1, stock: 5 }
const plum = { id: 2, stock: 3 }

const setup = () => {
  const items = atom([pear, plum])
  const rows = reatomRowsByKey(
    items,
    (item) => item.id,
    (id, current) => ({
      id,
      current,
      draft: atom(''),
    }),
  )
  return { items, rows }
}

test('fresh records update readers without publishing a new list', () => {
  const { items, rows } = setup()
  const list = rows()
  const [first, second] = list
  first.draft.set('order two')
  const seen = vi.fn()
  const stop = first.current.subscribe(seen)
  const fresh = { ...pear, stock: 8 }
  items.set([fresh, { ...plum }])
  notify()
  expect(seen).toHaveBeenLastCalledWith(fresh)
  expect(rows()).toBe(list)
  items.set([plum, fresh])
  expect(rows()[0]).toBe(second)
  expect(rows()[1]).toBe(first)
  expect(rows()[1].draft()).toBe('order two')
  stop()
})

test('removal retires the reader even if only that reader observes the gap', () => {
  const { items, rows } = setup()
  const [first, second] = rows()
  items.set([plum])
  expect(first.current()).toBeUndefined()
  items.set([plum, pear])
  expect(rows()[0]).toBe(second)
  expect(rows()[1]).not.toBe(first)
  expect(first.current()).toBeUndefined()
  expect(rows()[1].current()).toBe(pear)
  items.set([])
  expect(rows()).toEqual([])
})

test('rejects duplicate keys before creating models', () => {
  const items = atom([pear, { ...pear }])
  const create = vi.fn()
  const rows = reatomRowsByKey(items, (item) => item.id, create, 'stock')
  expect(() => rows()).toThrow('stock: duplicate key 1')
  expect(create).not.toHaveBeenCalled()
  items.set([plum])
  expect(rows()).toHaveLength(1)
})

test('last disconnect releases models', () => {
  const { rows } = setup()
  const stop = rows.subscribe()
  const other = rows.subscribe(() => {})
  notify()
  const first = rows()[0]
  stop()
  notify()
  expect(rows()[0]).toBe(first)
  other()
  notify()
  expect(first.current()).toBeUndefined()
  const reconnect = rows.subscribe()
  expect(rows()[0]).not.toBe(first)
  reconnect()
})

test('contexts own separate models', () => {
  const { rows } = setup()
  expect(context.start().run(() => rows()[0])).not.toBe(rows()[0])
})

test('subscribed rows drop missing keys and keep the surviving models', () => {
  const { items, rows } = setup()
  const stop = rows.subscribe()
  const [first, second] = rows()
  items.set([plum])
  notify()
  items.set([pear, plum])
  notify()
  expect(rows()[0]).not.toBe(first)
  expect(rows()[1]).toBe(second)
  expect(first.current()).toBeUndefined()
  stop()
})

test('a queued disconnect cannot replace models after a quick reconnect', () => {
  const { rows } = setup()
  const stop = rows.subscribe()
  notify()
  const list = rows()
  stop()
  const seen = vi.fn()
  const reconnect = rows.subscribe(seen)
  rows()[0].draft.set('ripe')
  notify()
  expect(seen).toHaveBeenCalledOnce()
  expect(rows()).toBe(list)
  expect(rows()[0].draft()).toBe('ripe')
  reconnect()
})

test('factory snapshots do not subscribe the list to unrelated atoms', () => {
  const initial = atom('ripe')
  const items = atom([pear])
  const rows = reatomRowsByKey(
    items,
    (item) => item.id,
    (_, current) => ({
      draft: atom(initial()),
      stock: current()?.stock,
    }),
  )
  const stop = rows.subscribe()
  notify()
  expect(isConnected(initial)).toBe(false)
  const list = rows()
  initial.set('sold')
  items.set([{ ...pear, stock: 0 }])
  notify()
  expect(rows()).toBe(list)
  expect(rows()[0].draft()).toBe('ripe')
  expect(rows()[0].stock).toBe(5)
  stop()
})
