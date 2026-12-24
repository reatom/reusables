import {
  abortVar,
  context,
  reatomField,
  reatomForm,
  sleep,
  wrap,
} from '@reatom/core'
import { afterEach, beforeEach, describe, expect, test, vi } from 'test'

import { withFormAutoSubmit } from './with-form-auto-submit'
import { withFormSavedState } from './with-form-saved-state'

const reatomSavedForm = ({ saveMs = 0, resetOnSubmit = false } = {}) => {
  const sent: string[] = []
  const form = reatomForm(
    { name: '' },
    {
      resetOnSubmit,
      onSubmit: async (state: { name: string }) => {
        sent.push(state.name)
        if (saveMs) await wrap(sleep(saveMs))
      },
    },
  ).extend(withFormAutoSubmit({ debounceMs: 50 }))
  return { form, sent }
}

describe('withFormAutoSubmit', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())
  test('submits after debounce when dirty', async () => {
    const submitSpy = vi.fn(async (state: { name: string }) => state)

    const form = reatomForm({ name: '' }, { onSubmit: submitSpy }).extend(
      withFormAutoSubmit({ debounceMs: 50 }),
    )

    form.waitAutoSubmit()

    form.fields.name.change('Ada')

    expect(submitSpy).toHaveBeenCalledTimes(0)

    await wrap(vi.advanceTimersByTimeAsync(100))

    expect(submitSpy).toHaveBeenCalledTimes(1)
    expect(submitSpy).toHaveBeenCalledWith({ name: 'Ada' })
    expect(form.focus().dirty).toBe(false)
  })

  test('debounces rapid changes to the latest value', async () => {
    const submitSpy = vi.fn(async (state: { name: string }) => state)

    const form = reatomForm({ name: '' }, { onSubmit: submitSpy }).extend(
      withFormAutoSubmit({ debounceMs: 50 }),
    )

    form.waitAutoSubmit()

    form.fields.name.change('A')
    form.fields.name.change('B')

    await wrap(vi.advanceTimersByTimeAsync(100))

    expect(submitSpy).toHaveBeenCalledTimes(1)
    expect(submitSpy).toHaveBeenCalledWith({ name: 'B' })
  })

  test('waits until the changes stop', async () => {
    const submitSpy = vi.fn(async (state: { name: string }) => state)

    const form = reatomForm({ name: '' }, { onSubmit: submitSpy }).extend(
      withFormAutoSubmit({ debounceMs: 50 }),
    )

    form.waitAutoSubmit()

    for (const name of ['A', 'Ad', 'Ada', 'Ada ', 'Ada L']) {
      form.fields.name.change(name)
      await wrap(vi.advanceTimersByTimeAsync(30))
    }
    expect(submitSpy).toHaveBeenCalledTimes(0)

    await wrap(vi.advanceTimersByTimeAsync(50))
    expect(submitSpy).toHaveBeenCalledTimes(1)
    expect(submitSpy).toHaveBeenCalledWith({ name: 'Ada L' })
  })

  test('keeps the form dirty after a failed submit and sends the next change', async () => {
    const submitSpy = vi.fn(async (state: { name: string }) => state)
    submitSpy.mockRejectedValueOnce(new Error('offline'))

    const form = reatomForm({ name: '' }, { onSubmit: submitSpy }).extend(
      withFormAutoSubmit({ debounceMs: 50 }),
    )

    form.waitAutoSubmit()

    form.fields.name.change('Ada')
    await wrap(vi.advanceTimersByTimeAsync(500))
    expect(submitSpy).toHaveBeenCalledTimes(1)
    expect(form.focus().dirty).toBe(true)
    expect(form.submit.error()).toEqual(new Error('offline'))

    form.fields.name.change('Ada L')
    await wrap(vi.advanceTimersByTimeAsync(100))
    expect(submitSpy).toHaveBeenCalledTimes(2)
    expect(submitSpy).toHaveBeenLastCalledWith({ name: 'Ada L' })
    expect(form.focus().dirty).toBe(false)
  })

  test('sends a change made while a submit is running', async () => {
    const submitSpy = vi.fn(async (state: { name: string }) => {
      await wrap(new Promise((resolve) => setTimeout(resolve, 200)))
      return state
    })

    const form = reatomForm({ name: '' }, { onSubmit: submitSpy }).extend(
      withFormAutoSubmit({ debounceMs: 50 }),
    )

    form.waitAutoSubmit()

    form.fields.name.change('Ada')
    await wrap(vi.advanceTimersByTimeAsync(100))
    form.fields.name.change('Bob')
    await wrap(vi.advanceTimersByTimeAsync(1000))

    expect(submitSpy.mock.calls.map(([state]) => state.name)).toEqual([
      'Ada',
      'Bob',
    ])
    expect(form.fields.name()).toBe('Bob')
    expect(form.focus().dirty).toBe(false)
  })

  test('restarts the wait at each change', async () => {
    const { form, sent } = reatomSavedForm()
    form.waitAutoSubmit()

    form.fields.name.change('A')
    await wrap(vi.advanceTimersByTimeAsync(10))
    form.fields.name.change('B')
    await wrap(vi.advanceTimersByTimeAsync(49))
    expect(sent).toEqual([])

    await wrap(vi.advanceTimersByTimeAsync(1))
    expect(sent).toEqual(['B'])
  })

  test('sends once with resetOnSubmit', async () => {
    const { form, sent } = reatomSavedForm({ resetOnSubmit: true })
    form.waitAutoSubmit()

    form.fields.name.change('A')
    await wrap(vi.advanceTimersByTimeAsync(3000))

    expect(sent).toEqual(['A'])
    expect(form.fields.name()).toBe('')
  })

  test('sends values that were dirty before the start', async () => {
    const { form, sent } = reatomSavedForm()

    form.fields.name.change('A')
    form.waitAutoSubmit()
    await wrap(vi.advanceTimersByTimeAsync(1000))

    expect(sent).toEqual(['A'])
  })

  test('keeps an initial value set while a submit is running', async () => {
    const { form, sent } = reatomSavedForm({ saveMs: 200 })
    form.waitAutoSubmit()

    form.fields.name.change('A')
    await wrap(vi.advanceTimersByTimeAsync(100))
    form.fields.name.change('B')
    form.init({ name: 'B' })
    await wrap(vi.advanceTimersByTimeAsync(1000))

    expect(sent).toEqual(['A', 'B'])
    expect(form.fields.name.initState()).toBe('B')
    expect(form.focus().dirty).toBe(false)
  })

  for (const submitAt of [20, 100]) {
    test(`does not disturb a submit by hand at ${submitAt} ms`, async () => {
      const { form, sent } = reatomSavedForm({ saveMs: 200 })
      const fulfilled = vi.fn()
      form.waitAutoSubmit()

      form.fields.name.change('A')
      await wrap(vi.advanceTimersByTimeAsync(submitAt))
      form.submit().then(fulfilled, () => {})
      await wrap(vi.advanceTimersByTimeAsync(1000))

      // At 100 ms the first request already runs.
      expect(sent).toEqual(submitAt === 20 ? ['A'] : ['A', 'A'])
      expect(fulfilled).toHaveBeenCalledTimes(1)
      expect(form.focus().dirty).toBe(false)
    })
  }

  test('sends a change back in a field array', async () => {
    const sent: string[][] = []
    const form = reatomForm(
      { tags: ['A'] },
      {
        onSubmit: async (state: { tags: string[] }) => {
          sent.push([...state.tags])
        },
      },
    ).extend(withFormAutoSubmit({ debounceMs: 50 }))
    form.waitAutoSubmit()

    form.fields.tags.array()[0]!.change('B')
    await wrap(vi.advanceTimersByTimeAsync(500))
    form.fields.tags.array()[0]!.change('A')
    await wrap(vi.advanceTimersByTimeAsync(500))

    expect(sent).toEqual([['B'], ['A']])
  })

  test('sends a change back to the first value during a submit', async () => {
    const { form, sent } = reatomSavedForm({ saveMs: 200 })
    form.waitAutoSubmit()

    form.fields.name.change('A')
    await wrap(vi.advanceTimersByTimeAsync(100))
    form.fields.name.change('')
    await wrap(vi.advanceTimersByTimeAsync(1000))

    expect(sent).toEqual(['A', ''])
    expect(form.focus().dirty).toBe(false)
  })

  test('sends a change made during an async check of the form', async () => {
    const sent: string[] = []
    const form = reatomForm(
      { name: '' },
      {
        validateBeforeSubmit: async () => {
          await wrap(sleep(100))
        },
        onSubmit: async (state: { name: string }) => {
          sent.push(state.name)
        },
      },
    ).extend(withFormAutoSubmit({ debounceMs: 50 }))
    form.waitAutoSubmit()

    form.fields.name.change('A')
    await wrap(vi.advanceTimersByTimeAsync(100))
    form.fields.name.change('B')
    await wrap(vi.advanceTimersByTimeAsync(1000))

    expect(sent).toEqual(['A', 'B'])
    expect(form.focus().dirty).toBe(false)
  })

  test('sends a dirty field after it is enabled', async () => {
    const { form, sent } = reatomSavedForm()
    form.waitAutoSubmit()

    form.fields.name.disabled.set(true)
    form.fields.name.change('A')
    await wrap(vi.advanceTimersByTimeAsync(200))
    expect(sent).toEqual([])

    form.fields.name.disabled.set(false)
    await wrap(vi.advanceTimersByTimeAsync(200))
    expect(sent).toEqual(['A'])
  })

  test('does not repeat a submit that ends with its own AbortError', async () => {
    const onSubmit = vi.fn(async (): Promise<void> => {
      throw new DOMException('timeout', 'AbortError')
    })
    const form = reatomForm({ name: '' }, { onSubmit }).extend(
      withFormAutoSubmit({ debounceMs: 50 }),
    )
    form.waitAutoSubmit()

    form.fields.name.change('A')
    await wrap(vi.advanceTimersByTimeAsync(1000))

    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  test('keeps the values of two contexts apart', async () => {
    const { form, sent } = reatomSavedForm({ saveMs: 200 })
    const contexts = [context.start(), context.start()]
    const names = ['A', 'B']

    contexts.forEach((frame, index) =>
      frame.run(() => {
        form.waitAutoSubmit()
        form.fields.name.change(names[index]!)
      }),
    )
    await wrap(vi.advanceTimersByTimeAsync(1000))

    expect(sent).toEqual(['A', 'B'])
    expect(
      contexts.map((frame) => frame.run(() => form.fields.name.initState())),
    ).toEqual(['A', 'B'])
  })

  test('sends a change back during a submit by hand', async () => {
    const { form, sent } = reatomSavedForm({ saveMs: 200 })
    form.waitAutoSubmit()

    form.fields.name.change('A')
    form.submit()
    await wrap(vi.advanceTimersByTimeAsync(100))
    form.fields.name.change('')
    await wrap(vi.advanceTimersByTimeAsync(1000))

    expect(sent).toEqual(['A', ''])
  })

  test('sends the first value again after a failure', async () => {
    const onSubmit = vi.fn(async (state: { name: string }) => state)
    onSubmit.mockRejectedValueOnce(new Error('timeout'))
    const form = reatomForm({ name: '' }, { onSubmit }).extend(
      withFormAutoSubmit({ debounceMs: 50 }),
    )
    form.waitAutoSubmit()

    form.fields.name.change('A')
    await wrap(vi.advanceTimersByTimeAsync(200))
    form.fields.name.change('')
    await wrap(vi.advanceTimersByTimeAsync(200))

    expect(onSubmit.mock.calls.map(([state]) => state.name)).toEqual(['A', ''])
  })

  test('sends a change back during a submit that ran before the start', async () => {
    const { form, sent } = reatomSavedForm({ saveMs: 200 })

    form.fields.name.change('A')
    form.submit()
    await wrap(vi.advanceTimersByTimeAsync(100))
    form.waitAutoSubmit()
    form.fields.name.change('')
    await wrap(vi.advanceTimersByTimeAsync(1000))

    expect(sent).toEqual(['A', ''])
  })

  test('saves the value that was sent after an async field check', async () => {
    const sent: string[] = []
    const name = reatomField('', {
      validate: async () => {
        await wrap(sleep(100))
      },
    })
    const form = reatomForm(
      { name },
      { onSubmit: async (state) => void sent.push(state.name) },
    ).extend(withFormAutoSubmit({ debounceMs: 50 }))
    form.waitAutoSubmit()

    name.change('A')
    await wrap(vi.advanceTimersByTimeAsync(100))
    name.change('B')
    await wrap(vi.advanceTimersByTimeAsync(1000))

    expect(sent).toEqual(['B'])
    form.reset()
    expect(name()).toBe('B')
  })

  test('keeps an equal initial value set during a submit, in any order of extensions', async () => {
    const save = withFormSavedState()
    const auto = withFormAutoSubmit({ debounceMs: 50 })
    const create = () =>
      reatomForm({ name: '' }, { onSubmit: () => wrap(sleep(200)) })
    for (const form of [
      create().extend(auto),
      create().extend(save).extend(auto),
      create().extend(auto).extend(save),
    ]) {
      form.waitAutoSubmit()
      form.fields.name.change('A')
      await wrap(vi.advanceTimersByTimeAsync(100))
      form.init({ name: '' })
      await wrap(vi.advanceTimersByTimeAsync(1000))

      expect(form.fields.name.initState()).toBe('')
      expect(form.focus().dirty).toBe(true)
    }
  })

  test('rejects a form with a required submit parameter', () => {
    const form = reatomForm(
      { name: '' },
      { onSubmit: async (_state, id: string) => void id },
    )
    // @ts-expect-error An automatic submit has no `id`.
    expect(form.extend(withFormAutoSubmit()).waitAutoSubmit).toBeDefined()
  })

  test('stops after abort', async () => {
    const submitSpy = vi.fn(async (state: { name: string }) => state)

    const form = reatomForm({ name: '' }, { onSubmit: submitSpy }).extend(
      withFormAutoSubmit({ debounceMs: 50 }),
    )

    const controller = abortVar.createAndRun(() => {
      form.waitAutoSubmit()
      return abortVar.get()!
    })

    form.fields.name.change('Ada')
    await wrap(vi.advanceTimersByTimeAsync(100))
    expect(submitSpy).toHaveBeenCalledTimes(1)

    controller.abort()
    await wrap(vi.advanceTimersByTimeAsync(0))

    form.fields.name.change('Bob')
    await wrap(vi.advanceTimersByTimeAsync(100))
    expect(submitSpy).toHaveBeenCalledTimes(1)
  })

  test('does not repeat a failed submit without a change', async () => {
    const sent: string[] = []
    const reatomFailing = (checkMs: number) =>
      reatomForm(
        {
          name: reatomField('', {
            validate: async () => {
              if (checkMs) await wrap(sleep(checkMs))
            },
          }),
        },
        {
          onSubmit: async ({ name }): Promise<void> => {
            sent.push(name)
            await wrap(sleep(100))
            throw new Error('offline')
          },
        },
      ).extend(withFormAutoSubmit({ debounceMs: 50 }))

    const byHand = reatomFailing(0)
    byHand.waitAutoSubmit()
    byHand.fields.name.change('A')
    await wrap(vi.advanceTimersByTimeAsync(10))
    byHand.submit().catch(() => {})
    await wrap(vi.advanceTimersByTimeAsync(1000))
    expect(sent).toEqual(['A'])

    const checked = reatomFailing(100)
    checked.waitAutoSubmit()
    checked.fields.name.change('B')
    await wrap(vi.advanceTimersByTimeAsync(100))
    checked.fields.name.change('C')
    await wrap(vi.advanceTimersByTimeAsync(1000))
    expect(sent).toEqual(['A', 'C'])

    checked.fields.name.change('')
    await wrap(vi.advanceTimersByTimeAsync(1000))
    expect(sent).toEqual(['A', 'C', ''])
  })

  test('sends an edit made while a validation fails', async () => {
    const sent: string[] = []
    const form = reatomForm(
      { name: '' },
      {
        validateBeforeSubmit: async ({ name }): Promise<void> => {
          await wrap(sleep(100))
          if (name.startsWith('bad')) throw new Error('invalid')
        },
        onSubmit: async ({ name }) => void sent.push(name),
      },
    ).extend(withFormAutoSubmit({ debounceMs: 50 }))
    form.waitAutoSubmit()

    form.fields.name.change('bad 1')
    await wrap(vi.advanceTimersByTimeAsync(100))
    form.fields.name.change('A')
    await wrap(vi.advanceTimersByTimeAsync(1000))
    expect(sent).toEqual(['A'])

    // Also when an earlier submit has sent the newer value before.
    form.fields.name.change('bad 2')
    await wrap(vi.advanceTimersByTimeAsync(100))
    form.fields.name.change('A')
    await wrap(vi.advanceTimersByTimeAsync(10))
    form.fields.name.change('B')
    await wrap(vi.advanceTimersByTimeAsync(1000))
    expect(sent).toEqual(['A', 'B'])
  })

  test('does not repeat a failed validation of a submit by hand', async () => {
    const checks: string[] = []
    const form = reatomForm(
      { name: '' },
      {
        validateBeforeSubmit: async ({ name }): Promise<void> => {
          checks.push(name)
          await wrap(sleep(100))
          if (checks.length === 1) throw new Error('offline')
        },
        onSubmit: async () => {},
      },
    ).extend(withFormAutoSubmit({ debounceMs: 50 }))
    form.waitAutoSubmit()

    form.fields.name.change('A')
    form.submit().catch(() => {})
    await wrap(vi.advanceTimersByTimeAsync(1000))
    expect(checks).toEqual(['A'])

    form.fields.name.change('B')
    await wrap(vi.advanceTimersByTimeAsync(1000))
    expect(checks).toEqual(['A', 'B'])
  })

  test('sends a new group without fields after a failure', async () => {
    const sent: number[] = []
    const form = reatomForm(
      { name: '', groups: [{ tags: ['A'] }] },
      {
        onSubmit: async ({ groups }): Promise<void> => {
          sent.push(groups.length)
          await wrap(sleep(100))
          throw new Error('offline')
        },
      },
    ).extend(withFormAutoSubmit({ debounceMs: 50 }))
    form.waitAutoSubmit()

    form.fields.name.change('A')
    await wrap(vi.advanceTimersByTimeAsync(100))
    form.fields.groups.create({ tags: [] })
    await wrap(vi.advanceTimersByTimeAsync(1000))
    expect(sent).toEqual([1, 2])
  })

  test('a save in one context leaves the edit of another one', async () => {
    const { form, sent } = reatomSavedForm()
    const [first, second] = [context.start(), context.start()]
    first.run(() => {
      form.waitAutoSubmit()
      form.fields.name.change('A')
    })
    await wrap(vi.advanceTimersByTimeAsync(25))
    second.run(() => {
      form.waitAutoSubmit()
      form.fields.name.change('B')
    })
    await wrap(vi.advanceTimersByTimeAsync(1000))

    expect(sent).toEqual(['A', 'B'])
  })

  test('sends a list that changed during a failed submit', async () => {
    const run = async (
      change: (form: ReturnType<typeof reatomList>) => void,
    ) => {
      const sent: string[] = []
      const form = reatomList(sent)
      form.waitAutoSubmit()
      form.fields.tags.array()[0]!.change('C')
      await wrap(vi.advanceTimersByTimeAsync(100))
      change(form)
      await wrap(vi.advanceTimersByTimeAsync(1000))
      return sent
    }
    const reatomList = (sent: string[]) =>
      reatomForm(
        { tags: ['A', 'B'] },
        {
          onSubmit: async ({ tags }): Promise<void> => {
            sent.push(tags.join())
            await wrap(sleep(100))
            throw new Error('offline')
          },
        },
      ).extend(withFormAutoSubmit({ debounceMs: 50 }))

    expect(
      await wrap(run(({ fields }) => void fields.tags.create('D'))),
    ).toEqual(['C,B', 'C,B,D'])
    expect(
      await wrap(
        run(({ fields }) => void fields.tags.remove(fields.tags.array()[1]!)),
      ),
    ).toEqual(['C,B', 'C'])
    expect(
      await wrap(
        run(({ fields }) => {
          const [a, b] = fields.tags.array()
          fields.tags.swap(a!, b!)
        }),
      ),
    ).toEqual(['C,B', 'B,C'])
  })

  test('sends an edit made after a reset during a submit', async () => {
    const { form, sent } = reatomSavedForm({ saveMs: 200 })
    form.waitAutoSubmit()
    form.fields.name.change('A')
    await wrap(vi.advanceTimersByTimeAsync(100))
    form.reset()
    form.fields.name.change('B')
    await wrap(vi.advanceTimersByTimeAsync(1000))

    expect(sent).toEqual(['A', 'B'])
  })
})
