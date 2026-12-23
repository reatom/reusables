import { abortVar, reatomForm, wrap } from '@reatom/core'
import { afterEach, beforeEach, describe, expect, test, vi } from 'test'

import { withFormAutoSubmit } from './with-form-auto-submit'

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
})
