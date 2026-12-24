import { reatomForm, wrap } from '@reatom/core'
import { expect, test, vi } from 'test'
import { withFormScrollToError } from './with-form-scroll-to-error'

test('a rejected submit on the server does not read the DOM', async () => {
  const root = vi.fn(() => document.body)
  const form = reatomForm(
    {},
    {
      onSubmit() {
        throw new Error('Offline')
      },
    },
  ).extend(withFormScrollToError(root))
  await wrap(expect(form.submit()).rejects.toThrow('Offline'))
  expect(root).not.toHaveBeenCalled()
})
