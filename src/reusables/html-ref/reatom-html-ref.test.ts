import { atom, computed } from '@reatom/core'
import { expect, test } from 'test'
import { reatomHtmlRef } from './reatom-html-ref'

test('each reader keeps its own ref across renders, even for equal atom names', () => {
  const first = reatomHtmlRef('field')
  const second = reatomHtmlRef('field')
  const revision = atom(0, 'revision')
  const read = () => {
    revision()
    return [first.ref, second.ref]
  }
  const render = computed(read, 'render')
  const other = computed(read, 'other')
  const [a, b] = render()
  revision.set(1)
  expect(render()[0]).toBe(a)
  expect(render()[1]).toBe(b)
  expect(a).not.toBe(b)
  expect(other()[0]).not.toBe(a)
  expect(Object.keys(first)).not.toContain('ref')
})
