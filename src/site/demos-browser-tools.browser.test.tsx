import { context } from '@reatom/core'
import { reatomContext } from '@reatom/react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'test'
import { page, userEvent } from 'vitest/browser'

import documentTitle from '../reusables/document-title/with-document-title.demo'
import fetchAbortProbe from '../reusables/fetch-abort-probe/fetch-abort-probe.demo'
import hotWrap from '../reusables/hot-wrap/hot-wrap.demo'
import htmlRef from '../reusables/html-ref/reatom-html-ref.demo'
import logger from '../reusables/logger/with-logger.demo'
import type { MCPTool, MCPToolManager } from '../reusables/mcp/with-mcp'
import mcp from '../reusables/mcp/with-mcp.demo'
import react from '../reusables/react/with-react.demo'
import resizeObserver from '../reusables/resize-observer/with-resize-observer.demo'
import hashUrl from '../reusables/router/setup-hash-url/setup-hash-url.demo'
import storybookUrl from '../reusables/router/setup-storybook-url/setup-storybook-url.demo'
import breadcrumb from '../reusables/router/with-breadcrumb/with-breadcrumb.demo'
import stickToBottom from '../reusables/stick-to-bottom/reatom-stick-to-bottom.demo'
import storyFrame from '../reusables/storybook/story-frame.demo'
import themePreference from '../reusables/theme/reatom-theme-preference.demo'
import tweakpane from '../reusables/tweakpane/tweakpane.demo'
import type { Demo } from './demo'

const pageState = () => ({
  address: location.href,
  entries: history.length,
  fetch: window.fetch,
  nodes: document.body.childElementCount,
  title: document.title,
})

let before = pageState()
let unmount = () => {}

beforeEach(() => {
  localStorage.clear()
  document.title = 'Reusables'
  before = pageState()
})

// Each demo must leave the page as it was.
afterEach(async () => {
  unmount()
  await expect.poll(pageState).toEqual(before)
})

/** Shows a demo in its own context, 350 px wide, as the site does. */
const show = (demo: Demo) => {
  expect(demo.hint.length).toBeLessThanOrEqual(90)

  const frame = context.start()
  const { View } = frame.run(demo.setup)
  const container = document.createElement('div')
  container.style.width = '350px'
  document.body.append(container)
  const root = createRoot(container)
  root.render(
    <reatomContext.Provider value={frame}>
      <View />
    </reatomContext.Provider>,
  )
  unmount = () => {
    root.unmount()
    container.remove()
  }

  const view = page.elementLocator(container)
  return {
    container,
    view,
    press: (name: string) =>
      view.getByRole('button', { name, exact: true }).click(),
    toggle: () => view.getByRole('switch').click(),
    /** The visible text, with one space between the parts. */
    text: () => expect.poll(() => container.innerText.replace(/\s+/g, ' ')),
  }
}

test('setupHashUrl: a path changes the address, the address changes the path', async () => {
  const { view, press, text } = show(hashUrl)
  const address = view.getByRole('textbox')

  await press('/settings')
  await expect.element(address).toHaveValue('#/settings')
  await text().toContain('urlAtom().pathname /settings')

  await press('Back')
  await expect.element(address).toHaveValue('#/users/42')
  await text().toContain('urlAtom().pathname /users/42')

  await address.fill('#/about')
  await text().toContain('urlAtom().pathname /about')
})

test('setupStorybookUrl: the frame address stays only with the setup', async () => {
  const { press, text, toggle } = show(storybookUrl)

  await press('/settings')
  await text().toContain('pathname /settings')
  await text().toContain('/iframe.html?id=users')

  await toggle()
  await text().toContain('pathname /users/42')
  await press('/settings')
  await text().toContain('Frame address (fake) /settings')
})

test('withBreadcrumb: shows the path and the loaded name', async () => {
  const { press, text, view } = show(breadcrumb)
  const trail = view.getByRole('navigation', { name: 'Breadcrumbs' })

  await expect.element(trail).toHaveTextContent('HomeUsersAda')

  await press('/users/2/edit')
  await expect.element(trail).toHaveTextContent('HomeUsers…Edit')
  await expect.element(trail).toHaveTextContent('HomeUsersGraceEdit')

  await press('Users')
  await text().toContain('urlAtom().pathname /users ')
  await expect.element(trail).toHaveTextContent('HomeUsers')
})

test('withDocumentTitle: writes the title while it is connected', async () => {
  const { press, toggle } = show(documentTitle)

  await press('Add an unread message')
  expect(document.title).toBe('Reusables')

  await toggle()
  await expect.poll(() => document.title).toBe('(3) Inbox')
  await press('Add an unread message')
  await expect.poll(() => document.title).toBe('(4) Inbox')

  await toggle()
  await expect.poll(() => document.title).toBe('Reusables')

  // The cleanup check must also restore a title that is still connected.
  await toggle()
  await expect.poll(() => document.title).toBe('(4) Inbox')
})

test('withResizeObserver: shows the measured size', async () => {
  const { container, view } = show(resizeObserver)
  const width = () => Number.parseInt(container.querySelector('output')!.value)

  await expect.poll(width).toBeGreaterThan(50)
  const narrow = width()
  view.getByRole('slider').element().focus()
  await userEvent.keyboard('{End}')
  await expect.poll(width).toBeGreaterThan(narrow)
})

test('reatomHtmlRef: Focus follows the mounted input', async () => {
  const { container, press, text, view } = show(htmlRef)
  const field = view.getByRole('textbox')
  const focus = view.getByRole('button', { name: 'Focus', exact: true })
  await text().toContain('field()?.idfield-1')
  const original = field.element()

  await press('Focus')
  await expect.element(field).toHaveFocus()

  await press('Replace')
  await text().toContain('field()?.idfield-2')
  expect(original.isConnected).toBe(false)
  await expect.element(field).not.toHaveFocus()
  await press('Focus')
  await expect.element(field).toHaveFocus()

  await press('Hide')
  await text().toContain('field()?.idDetached')
  expect(container.querySelector('input')).toBeNull()
  await expect.element(focus).toBeDisabled()

  await press('Mount')
  await text().toContain('field()?.idfield-2')
  await press('Focus')
  await expect.element(field).toHaveFocus()
})

test('reatomStickToBottom: a wheel up stops it, the button follows again', async () => {
  const { press, text, view } = show(stickToBottom)
  const box = view.getByRole('region', { name: 'Answer' })
  await press('Stream an answer')
  const element = box.element()
  const distance = () =>
    element.scrollHeight - element.clientHeight - element.scrollTop

  await expect
    .poll(() => element.scrollTop, { timeout: 5000 })
    .toBeGreaterThan(40)
  await text().toContain('isFollowingtrue')

  await userEvent.wheel(box, { delta: { y: -30 } })
  await text().toContain('isFollowingfalse')
  await expect.poll(distance, { timeout: 5000 }).toBeGreaterThan(60)

  await press('Jump to latest')
  await text().toContain('isFollowingtrue')
  await expect.poll(distance).toBeLessThanOrEqual(1)
})

test('reatomThemePreference: changes the box and keeps its own key', async () => {
  const { container, press, text } = show(themePreference)

  await press('dark')
  await text().toContain('theme.resolved() dark')
  await expect
    .poll(() => container.querySelector('[style*="color-scheme: dark"]'))
    .toBeTruthy()
  expect(Object.keys(localStorage)).toEqual(['demo.reatomThemePreference'])
  expect(document.documentElement.getAttribute('style')).toBeNull()

  await press('light')
  await text().toContain('theme.resolved() light')
})

test('hotWrap: starts the timer on mount and stops it on unmount', async () => {
  const { text, toggle } = show(hotWrap)
  await text().toContain('calls: 0, timer off')

  await toggle()
  await text().toContain('hotWrap(refresh) calls: 0, timer on')
  await text().toContain('wrap(refresh) calls: 0, timer off')
  await expect
    .poll(() => document.body.innerText, { timeout: 3000 })
    .toContain('calls: 1, timer on')

  await toggle()
  await text().toMatch(/hotWrap\(refresh\) calls: \d, timer off/)
})

test('withReact: plain components share the atoms', async () => {
  const { press, text } = show(react)

  await press('Add one')
  await text().toContain('€24')
  await press('Clear')
  await text().toContain('€0')
})

test('withLogger: each call adds a line', async () => {
  const { press, text } = show(logger)
  await text().toContain('The log is empty.')

  await press('Add one')
  await text().toContain('quantity(2) → 2')
  await press('Send order')
  await text().toContain('sendOrder("tea") → ')
  await text().toContain('{"item":"tea","quantity":2}')
})

test('withMCP: the agent calls the registered tools', async () => {
  const { press, text } = show(mcp)

  await press('add-to-cart')
  await text().toContain('Agent gets {"items":1}')
  await press('read-cart')
  await text().toContain('Agent gets ["tea"]')
})

test('withMCP: a browser with WebMCP gets the tools', async () => {
  const native = new Map<string, MCPTool>()
  const toolManager: MCPToolManager = {
    async registerTool(tool, options) {
      native.set(tool.name, tool as unknown as MCPTool)
      options?.signal?.addEventListener('abort', () => {
        native.delete(tool.name)
      })
    },
  }
  vi.stubGlobal('toolManager', toolManager)
  try {
    const { text } = show(mcp)
    await expect
      .poll(() => [...native.keys()].sort())
      .toEqual(['add-to-cart', 'read-cart'])

    const { signal } = new AbortController()
    await native.get('add-to-cart')!.execute({ item: 'milk' }, { signal })
    await text().toContain('cart() milk')
    expect(await native.get('read-cart')!.execute({}, { signal })).toEqual([
      'milk',
    ])

    unmount()
    await expect.poll(() => native.has('add-to-cart')).toBe(false)
  } finally {
    vi.unstubAllGlobals()
  }
})

test('tweakpane: the panel and the atom follow each other', async () => {
  const { container, press, text } = show(tweakpane)
  const input = () => container.querySelector<HTMLInputElement>('.tp-txtv_i')
  await expect.poll(() => input()?.value).toBe('8')

  await userEvent.fill(input()!, '20')
  await userEvent.keyboard('{Enter}')
  await text().toContain('radius() 20')

  await press('Round')
  await expect.poll(() => input()?.value).toBe('40')

  await press('Reset')
  await text().toContain('radius() 8')

  unmount()
  await expect.poll(() => container.querySelector('.tp-rotv')).toBeNull()
})

test('storyFrame: each story starts with its own state', async () => {
  const { press, text } = show(storyFrame)

  await press('Like')
  await text().toContain('user: guestLike1')
  await press('member')
  await text().toContain('user: memberLike0')
  await text().toContain('outside the story 0')
})

test('fetchAbortProbe: passes with the signal and fails without it', async () => {
  const { press, text, toggle, view } = show(fetchAbortProbe)

  await press('Open the page')
  await text().toContain('pending')
  await press('Leave the page')
  await text().toContain('aborted Test passed')

  await toggle()
  await press('Open the page')
  await press('Leave the page')
  await expect
    .element(view.getByRole('button', { name: 'Open the page' }))
    .toBeDisabled()
  await text().toContain('orders request signal was not aborted')
  await text().toContain('pending Test failed')

  // The cleanup check must also restore a request that is still open.
  await press('Open the page')
})
