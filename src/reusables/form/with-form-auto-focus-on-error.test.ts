import { reatomField, reatomForm, wrap } from '@reatom/core'
import { describe, expect, test, vi } from 'test'

import { withFormAutoFocusOnError } from './with-form-auto-focus-on-error'

describe('withFormAutoFocusOnError', () => {
  test('focuses the first field with a validation error on submit rejection', async () => {
    const nameFocus = vi.fn()
    const emailFocus = vi.fn()

    const form = reatomForm(
      {
        name: reatomField('', {
          validate: ({ value }) => (!value ? 'Required' : ''),
        }),
        email: reatomField('', {
          validate: ({ value }) => (!value ? 'Required' : ''),
        }),
      },
      {
        onSubmit: async (state) => state,
      },
    ).extend(withFormAutoFocusOnError())

    form.fields.name.elementRef.set({ focus: nameFocus })
    form.fields.email.elementRef.set({ focus: emailFocus })

    await expect(form.submit()).rejects.toThrow('Required')

    expect(nameFocus).toHaveBeenCalledTimes(1)
    expect(emailFocus).toHaveBeenCalledTimes(0)
  })

  test('skips a disabled field and an error of an older value', async () => {
    const focus = vi.fn()
    const required = (disabled = false) =>
      reatomField('', {
        disabled,
        validate: ({ value }) => (!value ? 'Required' : ''),
      })
    const form = reatomForm(
      { off: required(true), email: required() },
      {
        onSubmit: async (): Promise<void> => {
          form.fields.email.change('')
          form.fields.email.validation.trigger()
          form.fields.email.change('Ada')
          throw new Error('Offline')
        },
      },
    ).extend(withFormAutoFocusOnError())
    form.fields.off.elementRef.set({ focus: () => focus('off') })
    form.fields.email.elementRef.set({ focus: () => focus('email') })

    await wrap(expect(form.submit()).rejects.toThrow('Required'))
    expect(focus.mock.calls).toEqual([['email']])

    form.fields.email.change('Ada')
    await wrap(expect(form.submit()).rejects.toThrow('Offline'))
    expect(focus).toHaveBeenCalledTimes(1)
  })

  test('skips a field without an element', async () => {
    const focus = vi.fn()
    const required = () =>
      reatomField('', {
        validate: ({ value }) => (!value ? 'Required' : ''),
      })
    const form = reatomForm(
      { hidden: required(), email: required() },
      { onSubmit: async (state) => state },
    ).extend(withFormAutoFocusOnError())
    form.fields.email.elementRef.set({ focus })

    await expect(form.submit()).rejects.toThrow('Required')

    expect(focus).toHaveBeenCalledTimes(1)
  })
})
