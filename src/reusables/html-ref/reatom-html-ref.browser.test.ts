import { context } from '@reatom/core'
import { expect, test } from 'test'
import { reatomHtmlRef } from './reatom-html-ref'

test('replacement and detach only change the context that read the callback', () => {
  const field = reatomHtmlRef<HTMLInputElement>('field')
  const a = context.start()
  const b = context.start()
  const attach = a.run(() => field.ref)
  const other = b.run(() => field.ref)
  const original = document.createElement('input')
  const replacement = document.createElement('input')
  expect(attach(original)).toBeUndefined()
  expect(a.run(() => field())).toBe(original)
  expect(b.run(() => field())).toBeNull()
  other(original)
  attach(null)
  attach(replacement)
  expect(a.run(() => field())).toBe(replacement)
  attach(null)
  expect(a.run(() => field())).toBeNull()
  expect(b.run(() => field())).toBe(original)
})
