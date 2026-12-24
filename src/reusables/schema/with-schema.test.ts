import type { AtomState } from '@reatom/core'
import type { StandardSchemaV1 } from '@standard-schema/spec'

import {
  atom,
  computed,
  effect,
  notify,
  sleep,
  withParams,
  wrap,
} from '@reatom/core'
import { expect, expectTypeOf, test } from 'test'

import { withSchema } from './with-schema'

const nonNegative: StandardSchemaV1<number> = {
  '~standard': {
    version: 1,
    vendor: 'test',
    validate: (value) =>
      typeof value === 'number' && value >= 0
        ? { value }
        : { issues: [{ message: 'Expected a non-negative number' }] },
  },
}

const trimmed: StandardSchemaV1<string> = {
  '~standard': {
    version: 1,
    vendor: 'test',
    validate: (value) =>
      typeof value === 'string'
        ? { value: value.trim() }
        : { issues: [{ message: 'Expected a string' }] },
  },
}

test('a rejected write leaves state readable, subscribers silent, and valid writes usable', () => {
  const value = atom(1, 'test.schema.value').extend(withSchema(nonNegative))
  const values: number[] = []
  const errors: unknown[] = []
  const unsubscribe = value.subscribe(
    (state) => values.push(state),
    (error) => errors.push(error),
  )
  try {
    expect(values).toEqual([1])
    expect(() => value.set(-1)).toThrow(
      'Schema validation failed for atom "test.schema.value"',
    )
    expect(() => value.set((previous) => previous - 2)).toThrow(
      'Schema validation failed',
    )
    notify()

    expect(values).toEqual([1])
    expect(errors).toEqual([])
    expect(value()).toBe(1)

    expect(value.set(2)).toBe(2)
    notify()
    expect(value()).toBe(2)
    expect(values).toEqual([1, 2])
    expect(errors).toEqual([])
  } finally {
    unsubscribe()
  }
})

test('an updater validates its result against the latest state and runs once', () => {
  const value = atom(1, 'test.schema.updater').extend(withSchema(nonNegative))
  value.set(4)
  const previous: number[] = []

  expect(
    value.set((state) => {
      previous.push(state)
      return state + 2
    }),
  ).toBe(6)
  expect(previous).toEqual([4])
  expect(value()).toBe(6)
  expect(() => value.set((state) => state - 7)).toThrow(
    'Schema validation failed',
  )
  expect(value()).toBe(6)
  expect(value.set((state) => state + 1)).toBe(7)
})

test('direct and updater writes store and return the normalized schema output', () => {
  const value = atom('initial', 'test.schema.normalized').extend(
    withSchema(trimmed),
  )

  expect(value.set('  direct  ')).toBe('direct')
  expect(value()).toBe('direct')
  expect(value.set((previous) => `  ${previous} update  `)).toBe(
    'direct update',
  )
  expect(value()).toBe('direct update')
})

test('falsy schema outputs are valid writes', () => {
  const value = atom(1, 'test.schema.zero').extend(withSchema(nonNegative))
  const text = atom('initial', 'test.schema.empty').extend(withSchema(trimmed))

  expect(value.set(0)).toBe(0)
  expect(value()).toBe(0)
  expect(text.set('   ')).toBe('')
  expect(text()).toBe('')
})

test('rejection errors carry the original issues, including paths and multiple messages', () => {
  const issues: readonly StandardSchemaV1.Issue[] = [
    { message: 'Invalid width', path: ['dimensions', { key: 'width' }] },
    { message: 'Invalid count', path: ['items', 0, 'count'] },
  ]
  const schema: StandardSchemaV1<number> = {
    '~standard': { version: 1, vendor: 'test', validate: () => ({ issues }) },
  }
  const value = atom(1, 'test.schema.issues').extend(withSchema(schema))

  let thrown: unknown
  try {
    value.set(2)
  } catch (error) {
    thrown = error
  }
  expect(thrown).toBeInstanceOf(Error)
  expect(thrown).toHaveProperty(
    'message',
    'Schema validation failed for atom "test.schema.issues"',
  )
  expect(thrown).toHaveProperty('issues', issues)
  if (thrown instanceof Error && 'issues' in thrown) {
    expect(thrown.issues).toBe(issues)
  }
  expect(value()).toBe(1)
})

test('an issues array rejects even when it is empty', () => {
  const schema: StandardSchemaV1<number> = {
    '~standard': {
      version: 1,
      vendor: 'test',
      validate: () => ({ issues: [] }),
    },
  }
  const value = atom(1, 'test.schema.emptyIssues').extend(withSchema(schema))

  expect(() => value.set(2)).toThrow('Schema validation failed')
  expect(value()).toBe(1)
})

test('initial values are trusted even when they fail the schema', () => {
  const value = atom(-1, 'test.schema.initial').extend(withSchema(nonNegative))

  expect(value()).toBe(-1)
  expect(() => value.set(-2)).toThrow('Schema validation failed')
  expect(value()).toBe(-1)
  expect(value.set(1)).toBe(1)
})

test('extension and reads neither eagerly initialize nor normalize a lazy initial value', () => {
  let initializations = 0
  const value = atom(() => {
    initializations += 1
    return '  initial  '
  }, 'test.schema.lazyInitial').extend(withSchema(trimmed))

  expect(initializations).toBe(0)
  expect(value()).toBe('  initial  ')
  expect(value()).toBe('  initial  ')
  expect(initializations).toBe(1)
  expect(value.set('  next  ')).toBe('next')
  expect(value()).toBe('next')
})

test.each(['resolved', 'rejected'] as const)(
  '%s async validation throws synchronously without changing state or notifying',
  async (outcome) => {
    const schema: StandardSchemaV1<number> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate: (value) => {
          if (value === 2) {
            return outcome === 'resolved'
              ? Promise.resolve({ value: 2 })
              : Promise.reject(new Error('Async validation failed'))
          }
          return nonNegative['~standard'].validate(value)
        },
      },
    }
    const value = atom(1, 'test.schema.async').extend(withSchema(schema))
    const values: number[] = []
    const errors: unknown[] = []
    const unsubscribe = value.subscribe(
      (state) => values.push(state),
      (error) => errors.push(error),
    )
    try {
      expect(() => value.set(2)).toThrow(TypeError)
      expect(() => value.set(2)).toThrow(
        'Async schema validation is not supported for atom "test.schema.async"',
      )
      await wrap(sleep(0))

      expect(value()).toBe(1)
      expect(values).toEqual([1])
      expect(errors).toEqual([])
      expect(value.set(3)).toBe(3)
      notify()
      expect(values).toEqual([1, 3])
      expect(errors).toEqual([])
    } finally {
      unsubscribe()
    }
  },
)

test('a validator exception propagates without poisoning state', () => {
  const failure = new Error('Validator failed')
  const schema: StandardSchemaV1<number> = {
    '~standard': {
      version: 1,
      vendor: 'test',
      validate: (value) => {
        if (value === 2) {
          throw failure
        }
        return nonNegative['~standard'].validate(value)
      },
    },
  }
  const value = atom(1, 'test.schema.exception').extend(withSchema(schema))

  expect(() => value.set(2)).toThrow(failure)
  expect(value()).toBe(1)
  expect(value.set(3)).toBe(3)
})

test('the extension preserves the atom reference, state type, and previously added methods', () => {
  const value = atom(1, 'test.schema.extended').extend(() => ({
    label: 'count',
  }))
  const extended = value.extend(withSchema(nonNegative))

  expect(extended).toBe(value)
  expect(extended.label).toBe('count')
  expectTypeOf(extended).toEqualTypeOf(value)
  expectTypeOf<AtomState<typeof extended>>().toEqualTypeOf<number>()
})

test('type constraints reject readonly computeds and incompatible schema state types', () => {
  // Typecheck compiles this callback; expectTypeOf never calls it.
  expectTypeOf(() => {
    // @ts-expect-error A computed has no writable set method.
    computed(() => 1, 'test.schema.readonly').extend(withSchema(nonNegative))
    // @ts-expect-error A string schema cannot validate a number atom.
    atom(1, 'test.schema.wrongState').extend(withSchema(trimmed))
    // @ts-expect-error Normalization can produce strings beyond this atom's literal state.
    atom<'initial'>('initial', 'narrow').extend(withSchema(trimmed))
  }).returns.toEqualTypeOf<void>()
})

test('callable schema output is stored as state rather than executed as another updater', () => {
  const initial = () => 'initial'
  const replacement = () => 'replacement'
  const schema: StandardSchemaV1<() => string> = {
    '~standard': {
      version: 1,
      vendor: 'test',
      validate: () => ({ value: replacement }),
    },
  }
  const value = atom<() => string>(
    () => initial,
    'test.schema.callable',
  ).extend(withSchema(schema))

  expect(value.set(() => initial)).toBe(replacement)
  expect(value()).toBe(replacement)
  expect(value()()).toBe('replacement')
})

test('an updater exception propagates without poisoning state', () => {
  const value = atom(1, 'test.schema.updaterException').extend(
    withSchema(nonNegative),
  )
  const failure = new Error('Updater failed')

  expect(() =>
    value.set(() => {
      throw failure
    }),
  ).toThrow(failure)
  expect(value()).toBe(1)
  expect(value.set(2)).toBe(2)
})

test('an updater write inside an effect does not subscribe the effect to the atom', () => {
  const value = atom(0, 'test.schema.effect').extend(withSchema(nonNegative))
  let runs = 0
  const writer = effect(() => {
    runs += 1
    if (runs === 1) {
      value.set((state) => state + 1)
    }
  }, 'test.schema.effect.write')
  try {
    notify()
    value.set(5)
    notify()

    expect(runs).toBe(1)
    expect(value()).toBe(5)
  } finally {
    writer.unsubscribe()
  }
})

test('passes the other arguments of withParams on', () => {
  const product = atom(0)
    .extend(withParams((value: number, factor = 1) => value * factor))
    .extend(withSchema(nonNegative))

  expect(product.set(3, 4)).toBe(12)
})

test('checks the input of withParams, before its conversion', () => {
  const before = atom(1)
    .extend(withParams((value: number) => value * 2))
    .extend(withSchema(nonNegative))
  const after = atom(1)
    .extend(withSchema(nonNegative))
    .extend(withParams((value: number) => value * 2))

  for (const value of [before, after]) {
    expect(value.set(3)).toBe(6)
    expect(() => value.set(-3)).toThrow('Schema validation failed')
    expect(value()).toBe(6)
  }
})
