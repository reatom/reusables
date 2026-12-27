import { context } from '@reatom/core'
import { expect, onTestFinished, test } from 'vitest'
import { userEvent } from 'vitest/browser'

import { reatomStickToBottom } from './reatom-stick-to-bottom'

const line = (text = 'line') => {
  const node = document.createElement('p')
  node.style.cssText = 'height: 40px; margin: 0'
  node.textContent = text
  return node
}

const setup = async (lines = 10) => {
  const frame = context.start()
  const chat = frame.run(() => reatomStickToBottom('chat'))
  const box = document.createElement('div')
  box.style.cssText = 'height: 100px; overflow: auto; font: 16px/20px monospace'
  box.append(...Array.from({ length: lines }, () => line()))
  document.body.append(box)
  const ref = frame.run(() => chat.ref)
  ref(box)
  onTestFinished(() => {
    ref(null)
    box.remove()
  })
  await settle()
  return {
    box,
    ref,
    distance: () => box.scrollHeight - box.clientHeight - box.scrollTop,
    isFollowing: () => frame.run(() => chat.isFollowing()),
    scrollToEnd: () => frame.run(() => chat.scrollToEnd()),
  }
}

/** Scroll events and ResizeObserver both run before the second frame. */
const settle = async () => {
  for (let i = 0; i < 3; i++)
    await new Promise((resolve) => requestAnimationFrame(resolve))
}

test('starts at the end and follows new nodes, text and late sizes', async () => {
  const { box, distance, isFollowing } = await setup()
  expect(box.scrollTop).toBe(300)

  box.append(line(), line())
  await settle()
  expect(distance()).toBe(0)

  // A text node has no element that a ResizeObserver can watch.
  const text = document.createTextNode('')
  box.append(text)
  text.data = 'word '.repeat(400)
  await settle()
  expect(distance()).toBe(0)

  const image = line()
  box.append(image)
  await settle()
  image.style.height = '500px'
  await settle()
  expect(distance()).toBe(0)

  box.style.height = '60px'
  await settle()
  expect(distance()).toBe(0)
  expect(isFollowing()).toBe(true)
})

test('a small scroll up stops it, and new content does not move the box', async () => {
  const { box, isFollowing } = await setup()
  box.scrollTop -= 5
  await settle()
  expect(isFollowing()).toBe(false)

  const top = box.scrollTop
  box.append(line(), line())
  await settle()
  expect(box.scrollTop).toBe(top)
  expect(isFollowing()).toBe(false)
})

test.each([
  ['scrollBy', (box: HTMLElement) => box.scrollBy(0, -5), 295],
  [
    'scrollIntoView',
    (box: HTMLElement) => box.children[2]!.scrollIntoView({ block: 'start' }),
    80,
  ],
])(
  '%s stops it, also when content comes before the scroll event',
  async (_, scrollUp, top) => {
    const { box, isFollowing } = await setup()
    scrollUp(box)
    box.append(line())
    await settle()
    expect(box.scrollTop).toBe(top)
    expect(isFollowing()).toBe(false)
  },
)

test('a move of one pixel before new content does not stop it', async () => {
  const { box, distance, isFollowing } = await setup()
  box.scrollBy(0, -1)
  box.append(line())
  await settle()
  expect(distance()).toBe(0)
  expect(isFollowing()).toBe(true)
})

test('a box that is moved in the document goes to the end with new content', async () => {
  const { box, distance, isFollowing } = await setup()
  document.body.prepend(box)
  await settle()
  expect(box.scrollTop).toBe(0)
  box.append(line())
  await settle()
  expect(distance()).toBe(0)
  expect(isFollowing()).toBe(true)
})

test('a box that is detached before the next frame is left alone', async () => {
  const { box, ref } = await setup()
  box.scrollBy(0, -75)
  box.append(line())
  await Promise.resolve()
  ref(null)
  await settle()
  expect(box.scrollTop).toBe(225)
})

test('a scroll down near the end and scrollToEnd follow again', async () => {
  const { box, distance, isFollowing, scrollToEnd } = await setup()
  box.scrollTop = 0
  await settle()
  box.scrollTop = 200
  await settle()
  expect(isFollowing()).toBe(false)
  box.scrollTop = 280
  await settle()
  expect(isFollowing()).toBe(true)
  box.append(line())
  await settle()
  expect(distance()).toBe(0)

  box.scrollTop = 0
  await settle()
  scrollToEnd()
  expect(distance()).toBe(0)
  expect(isFollowing()).toBe(true)
})

test('the wheel wins against content that grows in every frame', async () => {
  const { box, isFollowing } = await setup()
  let isStreaming = true
  const stream = () => {
    if (!isStreaming) return
    box.append(line())
    requestAnimationFrame(stream)
  }
  stream()
  onTestFinished(() => {
    isStreaming = false
  })
  await settle()
  expect(isFollowing()).toBe(true)
  await userEvent.wheel(box, { delta: { y: -60 } })
  await expect.poll(isFollowing).toBe(false)
  await settle()
  const top = box.scrollTop
  await settle()
  expect(box.scrollTop).toBeLessThanOrEqual(top)
  expect(isFollowing()).toBe(false)
})

test('content that is replaced with less content does not stop it', async () => {
  const { box, distance, isFollowing } = await setup(20)
  box.replaceChildren(line(), line(), line(), line())
  await settle()
  expect(isFollowing()).toBe(true)
  expect(distance()).toBe(0)
})

test('an emptied box follows again', async () => {
  const { box, distance, isFollowing } = await setup()
  box.scrollTop = 0
  await settle()
  expect(isFollowing()).toBe(false)
  box.replaceChildren()
  await settle()
  expect(isFollowing()).toBe(true)
  box.append(...Array.from({ length: 5 }, () => line()))
  await settle()
  expect(distance()).toBe(0)
})

test('a hidden box keeps its mode', async () => {
  const { box, distance, isFollowing } = await setup()
  box.style.display = 'none'
  await settle()
  box.append(line())
  await settle()
  box.style.display = ''
  await settle()
  expect(isFollowing()).toBe(true)
  expect(distance()).toBe(0)

  box.scrollTop = 100
  await settle()
  box.style.display = 'none'
  await settle()
  expect(isFollowing()).toBe(false)
})

test('a new element starts at the end, a detached one is left alone', async () => {
  const { box, ref, isFollowing } = await setup()
  box.scrollTop = 0
  await settle()
  ref(null)
  await settle()
  expect(isFollowing()).toBe(true)
  box.append(line())
  await settle()
  expect(box.scrollTop).toBe(0)
  box.scrollTop = 200
  await settle()
  box.scrollTop = 100
  await settle()
  expect(isFollowing()).toBe(true)
  ref(box)
  await settle()
  expect(box.scrollTop).toBe(340)
})
