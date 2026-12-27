import { describe, expect, notify, subscribe, test } from 'test'

import { reatomPressed } from './reatom-pressed'

describe('reatomPressed', () => {
  test('a repeat keeps the original value and its place', () => {
    const held = reatomPressed<string>('held')
    expect(held()).toEqual([])
    expect(held.press('KeyP', 'pan')).toBe(true)
    expect(held.press(7, 'zoom')).toBe(true)
    expect(held.press('KeyP', 'draw')).toBe(false)
    expect(held()).toEqual(['zoom', 'pan'])

    held.release('KeyP')
    expect(held()).toEqual(['zoom'])
    expect(held.press('KeyP', 'draw')).toBe(true)
    expect(held()).toEqual(['draw', 'zoom'])
  })

  test('sources with the same value release independently', () => {
    const held = reatomPressed<string>('held')
    held.press('KeyP', 'pan')
    held.press(1, 'zoom')
    expect(held.press(0, 'pan')).toBe(true)
    expect(held()).toEqual(['pan', 'zoom', 'pan'])

    held.release(0)
    expect(held()).toEqual(['zoom', 'pan'])
    held.release(1)
    expect(held()).toEqual(['pan'])
  })

  test('release without an ID clears all sources for reuse', () => {
    const held = reatomPressed<number>('held')
    held.press('1', 0)
    held.press(1, 2)
    expect(held()).toEqual([2, 0])
    held.release()
    expect(held()).toEqual([])
    expect(held.press(1, 3)).toBe(true)
    expect(held.press('1', 4)).toBe(true)
    expect(held()).toEqual([4, 3])
  })

  test('subscribers only see changes to the held values', () => {
    const held = reatomPressed<string>('held')
    const updates = subscribe(held)
    held.release()
    notify()
    held.press('KeyP', 'pan')
    notify()
    held.press('KeyP', 'pan')
    held.release('KeyZ')
    notify()
    held.release('KeyP')
    notify()
    held.release('KeyP')
    notify()
    expect(updates.mock.calls).toEqual([[[]], [['pan']], [[]]])
  })
})
