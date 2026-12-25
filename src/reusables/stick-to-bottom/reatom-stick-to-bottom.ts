import {
  action,
  atom,
  bind,
  computed,
  context,
  named,
  withChangeHook,
} from '@reatom/core'

import { reatomHtmlRef } from '../html-ref/reatom-html-ref'

/**
 * Keeps a scroll box at its end while the content grows, until the user scrolls
 * up. It follows again when the user comes back to the end.
 *
 * @example
 *   const chat = reatomStickToBottom('chat')
 *
 *   <div ref={chat.ref} style={{ overflow: 'auto' }}>…</div>
 *   {!chat.isFollowing() && (
 *   <button onClick={wrap(() => chat.scrollToEnd())}>Latest</button>
 *   )}
 */
export const reatomStickToBottom = (
  options:
    | string
    | {
        name?: string
        /** A scroll down to this distance from the end follows again. */
        thresholdPx?: number
      } = {},
) => {
  const { name = named('stickToBottom'), thresholdPx = 24 } =
    typeof options === 'string' ? { name: options } : options

  const following = atom(true, `${name}._following`)
  const attached = atom<AbortController | null>(null, `${name}._attached`)

  const toEnd = (box: HTMLElement) => {
    // `instant`: `scroll-behavior: smooth` would lag behind the content.
    box.scrollTo({ top: box.scrollHeight, behavior: 'instant' })
  }

  const attach = (box: HTMLElement, signal: AbortSignal) => {
    let lastTop = 0

    const readPosition = () => {
      const top = box.scrollTop
      const distance = box.scrollHeight - box.clientHeight - top
      // Only a scroll moves the top. Growth changes the distance alone, so a
      // large distance does not mean that the user left the end.
      if (distance <= 1) following.set(true)
      else if (top < lastTop) following.set(false)
      else if (top > lastTop && distance <= thresholdPx) following.set(true)
      lastTop = top
    }

    const onScroll = bind(readPosition, context())
    const onResize = bind(() => {
      // A hidden box has no size and no position.
      if (box.clientHeight === 0) return
      if (following()) toEnd(box)
      readPosition()
    }, context())

    // Sizes: the box itself, late images, fonts, opened details.
    const sizes = new ResizeObserver(onResize)
    sizes.observe(box)
    for (const child of box.children) sizes.observe(child)

    // Nodes and text: also a text node directly in the box, which has no size.
    const nodes = new MutationObserver((records) => {
      for (const { target, addedNodes, removedNodes } of records) {
        if (target !== box) continue
        for (const node of removedNodes)
          if (node instanceof Element) sizes.unobserve(node)
        for (const node of addedNodes)
          if (node instanceof Element && node.parentNode === box)
            sizes.observe(node)
      }
      onResize()
    })
    nodes.observe(box, { childList: true, characterData: true, subtree: true })

    box.addEventListener('scroll', onScroll, { passive: true, signal })
    signal.addEventListener('abort', () => {
      sizes.disconnect()
      nodes.disconnect()
    })
    onResize()
  }

  const element = reatomHtmlRef(name).extend(
    withChangeHook((box) => {
      attached()?.abort()
      const controller = box && new AbortController()
      attached.set(controller)
      following.set(true)
      if (controller) attach(box, controller.signal)
    }),
  )

  return element.extend(() => ({
    /** `false` from the moment the user scrolls up. */
    isFollowing: computed(() => following(), `${name}.isFollowing`),
    /** Goes to the end and follows again. */
    scrollToEnd: action(() => {
      following.set(true)
      const box = element()
      if (box) toEnd(box)
    }, `${name}.scrollToEnd`),
  }))
}
