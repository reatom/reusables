import { context, noop, urlAtom, type RootFrame } from '@reatom/core'

/**
 * Creates a context frame for a story with its own `urlAtom`, which does not
 * write to the address of the Storybook iframe.
 *
 * Call once per story in a Storybook decorator, and pass the frame to
 * `reatomContext.Provider`. It adds no listeners: `catchStoryLinks` does.
 *
 * @param initialPath - Optional path to navigate to after setup
 * @param beforeNavigate - Optional setup (e.g. auth state) executed inside the
 *   frame before navigation, so route matching and loader evaluation happen
 *   only once with the correct state, avoiding concurrent loader abort errors
 * @returns A context frame to provide to React context
 * @see https://dev.to/guria/reatom-extensibility-saves-the-day-595e
 */
export const setupStorybookUrl = (
  initialPath = '',
  beforeNavigate?: () => void,
): RootFrame => {
  const frame = context.start()
  frame.run(() => {
    urlAtom.sync.set(() => noop)
    beforeNavigate?.()
    const base = import.meta.env.BASE_URL ?? '/'
    const path = `${base.replace(/\/+$/, '')}/${initialPath.replace(/^\/+/, '')}`
    // A first `set` skips `urlAtom.init`, which listens to the whole document:
    // each story on the page would follow the links of the others.
    urlAtom.set(new URL(path, window.location.href))
    // `beforeNavigate` can read `urlAtom`, and the read calls `init`.
    urlAtom.init.abort()
  })

  return frame
}

/**
 * Makes the links inside a story change its `urlAtom` and not the page.
 *
 * @param frame - The frame from `setupStorybookUrl`
 * @param container - The element with the story
 * @returns A function that removes the listener
 */
export const catchStoryLinks = (
  frame: RootFrame,
  container: HTMLElement,
): (() => void) => {
  const onClick = (event: MouseEvent) => {
    const link =
      event.target instanceof Element ? event.target.closest('a') : null
    const href = link?.getAttribute('href')
    if (
      !link ||
      href == null ||
      event.defaultPrevented ||
      !event.composedPath().includes(container) ||
      event.button !== 0 ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      link.target === '_blank' ||
      link.rel === 'external' ||
      link.hasAttribute('download')
    ) {
      return
    }
    // A relative link starts from the route of the story, not from the iframe.
    const url = new URL(
      href,
      frame.run(() => urlAtom()),
    )
    if (url.origin !== window.location.origin) return
    event.preventDefault()
    frame.run(() => urlAtom.set(url))
  }
  // On the document, so the handlers of the story can prevent the click first.
  const { ownerDocument } = container
  ownerDocument.addEventListener('click', onClick)
  return () => ownerDocument.removeEventListener('click', onClick)
}
