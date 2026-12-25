import { expect, test } from 'test'

import { reatomStickToBottom } from './reatom-stick-to-bottom'

test('works without an element, as on a server', () => {
  const chat = reatomStickToBottom('chat')
  expect(chat()).toBeNull()
  expect(chat.isFollowing()).toBe(true)
  expect(() => chat.scrollToEnd()).not.toThrow()
})
