import { action, atom, context } from '@reatom/core'
import { expect, expectTypeOf, test } from 'test'
import { withCommand } from './with-command'

test('controls share a label, a shortcut and the state of a toggle', () => {
  const grid = atom(false, 'grid')
  const editing = atom(true, 'editing')
  const toggle = action(() => grid.set((v) => !v), 'toggle').extend(
    withCommand({
      label: () => (grid() ? 'Hide' : 'Show'),
      checked: grid,
      available: editing,
      shortcut: () => (editing() ? 'G' : null),
    }),
  )
  expect(toggle.label()).toBe('Show')
  expect(toggle.checked()).toBe(false)
  expect(toggle.shortcut()).toBe('G')
  expect(toggle.available()).toBe(true)
  expectTypeOf(toggle).returns.toEqualTypeOf<boolean>()
  expect(toggle()).toBe(true)
  expect(toggle.label()).toBe('Hide')
  expect(toggle.checked()).toBe(true)
  editing.set(false)
  expect(toggle.available()).toBe(false)
  expect(toggle.shortcut()).toBeNull()
  expect(context.start(() => toggle.checked())).toBe(false)
})

test('a plain command keeps its return value and has no check mark or key', () => {
  const save = action(() => 42, 'save').extend(
    withCommand({ label: () => 'Save' }),
  )
  expect(save.available()).toBe(true)
  expect(save.checked()).toBeNull()
  expect(save.shortcut()).toBeNull()
  expect(save()).toBe(42)
})

test('availability describes the control without intercepting direct calls', () => {
  const run = action(() => 'done', 'run').extend(
    withCommand({ label: () => 'Run', available: () => false }),
  )
  expect(run.available()).toBe(false)
  expect(run()).toBe('done')
})
