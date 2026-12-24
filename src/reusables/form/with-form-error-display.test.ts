import {
  reatomField,
  reatomFieldArray,
  reatomForm,
  sleep,
  wrap,
} from '@reatom/core'
import { expect, test } from 'test'
import {
  visibleFieldError,
  withFormErrorDisplay,
} from './with-form-error-display'

const requiredName = () =>
  reatomField('', {
    validate: ({ value }) => (value ? '' : 'Required'),
  })

test('an edit hides the retained field error without moving it into the alert', async () => {
  const name = requiredName()
  const form = reatomForm({ name }, { keepErrorOnChange: true }).extend(
    withFormErrorDisplay(),
  )
  await wrap(expect(form.submit()).rejects.toThrow('Required'))
  expect(visibleFieldError(name)).toBe('Required')
  expect(form.alertMessage()).toBeUndefined()
  name.change('Ada')
  expect(name.validation().error).toBe('Required')
  expect(visibleFieldError(name)).toBeUndefined()
  await wrap(form.validation.trigger())
  expect(form.submit.error()?.message).toBe('Required')
  expect(form.alertMessage()).toBeUndefined()
})

test('a request failure stays visible when another field becomes invalid', async () => {
  const name = requiredName()
  let fail = true
  const form = reatomForm(
    { name },
    {
      onSubmit() {
        if (fail) throw new Error('Offline')
      },
    },
  ).extend(withFormErrorDisplay())
  name.change('Ada')
  await wrap(expect(form.submit()).rejects.toThrow('Offline'))
  name.change('')
  name.validation.trigger()
  await wrap(sleep())
  expect(visibleFieldError(name)).toBe('Required')
  expect(form.alertMessage()).toBe('Offline')
  fail = false
  name.change('Ada')
  await wrap(form.submit())
  expect(form.alertMessage()).toBeUndefined()
})

test('a schema issue on an entire list stays with the list', async () => {
  const tags = reatomFieldArray(['one'], 'tags')
  const form = reatomForm(
    { tags },
    {
      schema: {
        '~standard': {
          version: 1,
          vendor: 'test',
          validate: () => ({
            issues: [{ path: ['tags'], message: 'Add another tag' }],
          }),
        },
      },
    },
  ).extend(withFormErrorDisplay())
  await wrap(expect(form.submit()).rejects.toThrow('Add another tag'))
  expect(tags.validation().error).toBe('Add another tag')
  expect(form.alertMessage()).toBeUndefined()
})

test('the mapping predicate receives the normalized submit error', async () => {
  const form = reatomForm(
    { name: 'Ada' },
    { onSubmit: () => Promise.reject('Taken') },
  ).extend(withFormErrorDisplay((error) => error.message === 'Taken'))
  await wrap(expect(form.submit()).rejects.toBe('Taken'))
  expect(form.alertMessage()).toBeUndefined()
})

test('a form-wide validation failure has a place to appear', async () => {
  const form = reatomForm(
    { name: 'Ada' },
    {
      validateBeforeSubmit() {
        throw new Error('Registration closed')
      },
    },
  ).extend(withFormErrorDisplay())
  await wrap(expect(form.submit()).rejects.toThrow('Registration closed'))
  expect(form.alertMessage()).toBe('Registration closed')
  form.reset()
  await wrap(sleep())
  expect(form.alertMessage()).toBeUndefined()
})

test('a mapped server issue stays handled after editing, even if a later error has the same text', async () => {
  const mapped = new Error('Taken')
  let failure = mapped
  const form = reatomForm(
    { name: 'Ada' },
    {
      onSubmit() {
        throw failure
      },
    },
  ).extend(withFormErrorDisplay((error) => error === mapped))
  await wrap(expect(form.submit()).rejects.toBe(mapped))
  form.fields.name.change('Grace')
  expect(form.alertMessage()).toBeUndefined()
  failure = new Error('Taken')
  await wrap(expect(form.submit()).rejects.toBe(failure))
  expect(form.alertMessage()).toBe('Taken')
})
