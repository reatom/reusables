import { reatomField, reatomForm } from '@reatom/core'
import { withFormScrollToError } from './with-form-scroll-to-error'

export function createOrderForm(root: HTMLFormElement) {
  const quantity = reatomField(0, {
    name: 'order.quantity',
    validate: ({ value }) => (value > 0 ? '' : 'Enter a positive quantity'),
  })
  const form = reatomForm({ quantity }, 'order').extend(
    withFormScrollToError(() => root),
  )

  const input = root.querySelector<HTMLInputElement>('input[name="quantity"]')!
  const unsubscribe = quantity.validation.subscribe(({ error, triggered }) => {
    input.setAttribute('aria-invalid', String(triggered && !!error))
  })
  return { form, unsubscribe }
}
