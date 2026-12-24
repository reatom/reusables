import {
  context,
  noop,
  reatomField,
  reatomFieldArray,
  reatomForm,
  sleep,
  wrap,
} from '@reatom/core'
import { afterEach, beforeEach, describe, expect, test, vi } from 'test'

import { withFormAutoSubmit } from './with-form-auto-submit'
import { withFormSavedState } from './with-form-saved-state'

const wait = (ms: number) => wrap(vi.advanceTimersByTimeAsync(ms))

/** A form with a save of 100 ms. `fail.next` makes the next save fail. */
const reatomProfile = ({ resetOnSubmit = false } = {}) => {
  const sent: Array<{ name: string; city: string }> = []
  const fail = { next: false }
  const form = reatomForm(
    { name: '', city: '' },
    {
      name: 'profile',
      resetOnSubmit,
      onSubmit: async (state: { name: string; city: string }) => {
        sent.push(state)
        const isFail = fail.next
        fail.next = false
        await wrap(sleep(100))
        if (isFail) throw new Error('offline')
      },
    },
  ).extend(withFormSavedState())
  const submit = () => void form.submit().catch(noop)
  return { form, sent, fail, submit }
}

describe('withFormSavedState', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  test('the form is not dirty after a successful submit', async () => {
    const { form, submit } = reatomProfile()
    form.fields.name.change('Ada')
    submit()
    await wait(99)
    expect(form.focus().dirty).toBe(true)

    await wait(1)
    expect(form.focus().dirty).toBe(false)
    expect(form()).toEqual({ name: 'Ada', city: '' })

    form.fields.name.change('')
    expect(form.focus().dirty).toBe(true)
    form.reset()
    expect(form.fields.name()).toBe('Ada')
  })

  test('is done when the promise of the submit ends', async () => {
    const { form } = reatomProfile()
    form.fields.name.change('Ada')
    let dirty: undefined | boolean
    form.submit().then(wrap(() => (dirty = form.focus().dirty)))
    await wait(100)

    expect(dirty).toBe(false)
  })

  test('an edit during the save stays dirty', async () => {
    const { form, submit } = reatomProfile()
    form.fields.name.change('Ada')
    submit()
    await wait(50)
    form.fields.name.change('Ada L')
    await wait(50)

    expect(form.fields.name()).toBe('Ada L')
    expect(form.focus().dirty).toBe(true)
    expect(form.fields.name.initState()).toBe('Ada')
    form.fields.name.change('Ada')
    expect(form.focus().dirty).toBe(false)
  })

  test('an edit back to the old initial value during the save is dirty', async () => {
    const { form, submit } = reatomProfile()
    form.fields.name.change('Ada')
    submit()
    await wait(50)
    form.fields.name.change('')
    expect(form.focus().dirty).toBe(false)
    await wait(50)

    expect(form.focus().dirty).toBe(true)
  })

  test('a failed submit changes nothing', async () => {
    const { form, fail, submit } = reatomProfile()
    form.fields.name.change('Ada')
    fail.next = true
    submit()
    await wait(100)

    expect(form.submit.error()?.message).toBe('offline')
    expect(form.fields.name.initState()).toBe('')
    expect(form.focus().dirty).toBe(true)

    submit()
    await wait(100)
    expect(form.focus().dirty).toBe(false)
  })

  test('a failed validation changes nothing', async () => {
    const form = reatomForm(
      { name: reatomField('', { validate: () => 'Bad name' }) },
      { name: 'invalid', onSubmit: async () => {} },
    ).extend(withFormSavedState())
    form.fields.name.change('Ada')
    await wrap(expect(form.submit()).rejects.toThrow('Bad name'))

    expect(form.fields.name.initState()).toBe('')
  })

  test('only the last of two submits counts', async () => {
    const { form, sent, submit } = reatomProfile()
    form.fields.name.change('A')
    submit()
    await wait(50)
    form.fields.name.change('B')
    submit()
    await wait(60)
    expect(form.fields.name.initState()).toBe('')

    await wait(40)
    expect(sent.map(({ name }) => name)).toEqual(['A', 'B'])
    expect(form.fields.name.initState()).toBe('B')
  })

  test('an init during the save wins', async () => {
    const { form, submit } = reatomProfile()
    form.fields.name.change('Ada')
    form.fields.city.change('London')
    submit()
    await wait(50)
    form.init({ name: 'Grace' })
    await wait(50)

    expect(form.fields.name.initState()).toBe('Grace')
    expect(form.fields.name.focus().dirty).toBe(true)
    expect(form.fields.city.initState()).toBe('London')
  })

  test('an init in the tick of the submit wins', async () => {
    const { form, submit } = reatomProfile()
    form.fields.name.change('pending')
    submit()
    form.init({ name: 'server' })
    await wait(100)

    expect(form.fields.name.initState()).toBe('server')
    expect(form.focus().dirty).toBe(true)
  })

  test('an init with the old initial value during the save wins', async () => {
    const { form, submit } = reatomProfile()
    form.fields.name.change('Ada')
    form.fields.city.change('London')
    submit()
    await wait(50)
    form.init({ name: '' })
    await wait(50)

    expect(form.fields.name.initState()).toBe('')
    expect(form.fields.city.initState()).toBe('London')

    submit()
    await wait(100)
    expect(form.focus().dirty).toBe(false)
  })

  test('an init before the submit does not stop the save', async () => {
    const { form, submit } = reatomProfile()
    form.fields.name.change('Ada')
    expect(form()).toEqual({ name: 'Ada', city: '' })
    form.init({ name: 'Grace' })
    submit()
    await wait(100)

    expect(form.fields.name.initState()).toBe('Ada')
    expect(form.focus().dirty).toBe(false)
  })

  test('resetOnSubmit still empties the form', async () => {
    const { form, sent, submit } = reatomProfile({ resetOnSubmit: true })
    form.fields.name.change('Ada')
    submit()
    await wait(100)

    expect(form()).toEqual({ name: '', city: '' })
    expect(form.focus().dirty).toBe(false)
    expect(form.fields.name.initState()).toBe('')

    form.fields.name.change('Grace')
    expect(form.focus().dirty).toBe(true)
    submit()
    await wait(100)
    expect(sent.map(({ name }) => name)).toEqual(['Ada', 'Grace'])
    expect(form.focus().dirty).toBe(false)
  })

  test('a reset during the save cancels it', async () => {
    const { form, submit } = reatomProfile()
    form.fields.name.change('Ada')
    submit()
    await wait(50)
    form.reset()
    await wait(1000)

    expect(form()).toEqual({ name: '', city: '' })
    expect(form.focus().dirty).toBe(false)
  })

  test('takes the values that a late validation lets through', async () => {
    const sent: string[] = []
    const form = reatomForm(
      {
        name: reatomField('', {
          validateOnChange: true,
          validate: async () => {
            await wrap(sleep(100))
          },
        }),
      },
      {
        name: 'late',
        validateBeforeSubmit: async () => {
          await wrap(sleep(100))
        },
        onSubmit: async (state: { name: string }) => {
          sent.push(state.name)
          await wrap(sleep(100))
        },
      },
    ).extend(withFormSavedState())
    form.fields.name.change('A')
    await wait(10)
    void form.submit()
    // The field validation runs. This edit is sent.
    await wait(50)
    form.fields.name.change('B')
    await wait(50)
    // `validateBeforeSubmit` runs. This edit is not sent.
    form.fields.name.change('C')
    await wait(500)

    expect(sent).toEqual(['B'])
    expect(form.fields.name.initState()).toBe('B')
    expect(form.focus().dirty).toBe(true)
  })

  test('uses the field values and not the output of a schema', async () => {
    const sent: unknown[] = []
    const schema = {
      '~standard': {
        version: 1 as const,
        vendor: 'test',
        validate: async (value: unknown) => {
          await sleep(100)
          return { value: { age: Number((value as { age: string }).age) } }
        },
      },
    }
    const form = reatomForm(
      { age: '' },
      {
        name: 'schema',
        schema,
        onSubmit: async (state) => {
          sent.push(state)
          await wrap(sleep(100))
        },
      },
    ).extend(withFormSavedState())
    form.fields.age.change('36')
    void form.submit()
    await wait(50)
    form.fields.age.change('37')
    await wait(500)

    expect(sent).toEqual([{ age: 36 }])
    expect(form.fields.age.initState()).toBe('36')
    expect(form.focus().dirty).toBe(true)
  })

  test('a schema validation of an edit does not change what was sent', async () => {
    const schema = {
      '~standard': {
        version: 1 as const,
        vendor: 'test',
        validate: (value: unknown) => ({ value: { ...(value as object) } }),
      },
    }
    const form = reatomForm(
      { name: reatomField('', { validateOnChange: true }) },
      {
        name: 'schemaEdit',
        schema,
        validateBeforeSubmit: async () => {
          await wrap(sleep(100))
        },
        onSubmit: async () => {},
      },
    ).extend(withFormSavedState())
    form.fields.name.change('A')
    await wait(10)
    void form.submit()
    await wait(50)
    form.fields.name.change('B')
    await wait(500)

    expect(form.fields.name.initState()).toBe('A')
    expect(form.focus().dirty).toBe(true)
  })

  test('can be added after the first read of the form', async () => {
    const form = reatomForm(
      { name: '' },
      { name: 'lateExtend', onSubmit: async () => {} },
    )
    form.fields.name.change('Ada')
    expect(form()).toEqual({ name: 'Ada' })
    form.extend(withFormSavedState())
    await wrap(form.submit())

    expect(form.focus().dirty).toBe(false)
  })

  test('saves the edits of items in a field array', async () => {
    const form = reatomForm(
      { tags: reatomFieldArray(['a', 'b'], 'tags') },
      {
        name: 'array',
        onSubmit: async () => {
          await wrap(sleep(100))
        },
      },
    ).extend(withFormSavedState())
    const [a, b] = form.fields.tags.array()
    a!.change('A')
    b!.change('B')
    const c = form.fields.tags.create('c')
    c.change('C')
    void form.submit()
    await wait(50)
    b!.change('B2')
    form.fields.tags.remove(a!)
    await wait(50)

    expect(form().tags).toEqual(['B2', 'C'])
    expect(b!.initState()).toBe('B')
    expect(b!.focus().dirty).toBe(true)
    expect(c.focus().dirty).toBe(false)
    expect(form.focus().dirty).toBe(true)
    b!.change('B')
    expect(form.focus().dirty).toBe(false)
  })

  test('leaves the initial list of a field array alone', async () => {
    const form = reatomForm(
      { tags: reatomFieldArray(['a'], 'tags') },
      { name: 'array', onSubmit: async () => {} },
    ).extend(withFormSavedState())
    const initial = form.fields.tags.initState()
    form.fields.tags.create('b')
    expect(form.focus().dirty).toBe(false)
    await wrap(form.submit())

    expect(form.fields.tags.initState()).toBe(initial)
    expect(form.fields.tags.focus().dirty).toBe(true)
  })

  test('works with fields that hold objects', async () => {
    const form = reatomForm(
      { range: reatomField({ from: 1, to: 2 }) },
      { name: 'object', onSubmit: async () => {} },
    ).extend(withFormSavedState())
    form.fields.range.change({ from: 1, to: 3 })
    await wrap(form.submit())

    expect(form.focus().dirty).toBe(false)
    expect(form.fields.range.initState()).toEqual({ from: 1, to: 3 })
  })

  test('the recipe for values that the server changes', async () => {
    const form = reatomForm(
      { name: '', city: '' },
      {
        name: 'normalised',
        onSubmit: async (state: { name: string; city: string }) => {
          await wrap(sleep(100))
          return { name: state.name.trim(), city: state.city.trim() }
        },
      },
    ).extend(withFormSavedState())
    const save = async () => {
      const saved = await wrap(form.submit())
      const unedited = form.fieldsList().filter((field) => !field.focus().dirty)
      form.init(saved)
      for (const field of unedited) field.reset()
    }
    form.fields.name.change(' Ada ')
    form.fields.city.change(' London ')
    void wrap(save())
    await wait(50)
    form.fields.city.change(' Paris ')
    await wait(50)

    expect(form()).toEqual({ name: 'Ada', city: ' Paris ' })
    expect(form.fields.name.focus().dirty).toBe(false)
    expect(form.fields.city.initState()).toBe('London')
    expect(form.fields.city.focus().dirty).toBe(true)
  })

  test('works together with withFormAutoSubmit', async () => {
    const sent: string[] = []
    const form = reatomForm(
      { name: '' },
      {
        name: 'auto',
        onSubmit: async (state: { name: string }) => {
          sent.push(state.name)
          await wrap(sleep(100))
        },
      },
    ).extend(withFormSavedState(), withFormAutoSubmit({ debounceMs: 50 }))
    void form.waitAutoSubmit()
    form.fields.name.change('A')
    await wait(100)
    form.fields.name.change('B')
    await wait(2000)

    expect(sent).toEqual(['A', 'B'])
    expect(form.focus().dirty).toBe(false)
  })

  test('two contexts have separate values', async () => {
    const { form, submit } = reatomProfile()
    form.fields.name.change('one')
    submit()
    await wrap(
      context.start(async () => {
        form.fields.name.change('two')
        submit()
        await wait(100)
        expect(form.fields.name.initState()).toBe('two')
      }),
    )

    expect(form.fields.name.initState()).toBe('one')
    expect(form.focus().dirty).toBe(false)
  })

  test('a validation by hand during a submit does not change what was sent', async () => {
    const sent: string[] = []
    const form = reatomForm(
      { name: 'A' },
      {
        name: 'schemaByHand',
        schema: {
          '~standard': {
            version: 1,
            vendor: 'test',
            validate: (value: unknown) => ({
              value: value as { name: string },
            }),
          },
        },
        onSubmit: async (state: { name: string }) => {
          sent.push(state.name)
        },
      },
    ).extend(withFormSavedState())

    const submitted = form.submit()
    queueMicrotask(
      wrap(() => {
        form.fields.name.change('B')
        void form.validation.trigger()
      }),
    )
    await wrap(submitted)

    expect(sent).toEqual(['A'])
    expect(form.fields.name.initState()).toBe('A')
    expect(form.focus().dirty).toBe(true)
  })

  // Vitest fails the run when a rejection stays unhandled. The gap was between
  // two steps of the first submit, so try each moment.
  test('a replaced submit leaves no unhandled rejection', async () => {
    vi.useRealTimers()
    for (let steps = 0; steps < 10; steps++) {
      const name = reatomField('A', {
        name: `replaced.${steps}`,
        validate: async () => {
          await wrap(sleep(1))
          return undefined
        },
      })
      const form = reatomForm(
        { name },
        { name: `replacedForm.${steps}`, onSubmit: async () => {} },
      ).extend(withFormSavedState())

      form.fields.name.change('B')
      const first = form.submit().catch(() => {})
      for (let i = 0; i < steps; i++) await wrap(Promise.resolve())
      const second = form.submit().catch(() => {})
      await wrap(Promise.all([first, second]))
      await wrap(sleep(1))

      expect(form.submit.pending()).toBe(0)
    }
  })
})
