import { atom, notify, urlAtom } from '@reatom/core'
import { describe, test, beforeEach, expect, vi } from 'test'

import { setupStorybookUrl } from './setup-storybook-url'

beforeEach(() => {
  // Reset to a known URL
  window.history.replaceState({}, '', '/')
})

describe('setupStorybookUrl', () => {
  test('returns a context frame', () => {
    const frame = setupStorybookUrl()
    expect(frame).toBeDefined()
    expect(typeof frame.run).toBe('function')
  })

  test('disables sync by setting it to noop', () => {
    const originalHref = window.location.href
    const frame = setupStorybookUrl()

    frame.run(() => {
      // urlAtom.sync should now be noop — calling it should not change the URL
      urlAtom.sync()(new URL('https://example.com/test'))
      expect(window.location.href).toBe(originalHref)
    })
  })

  test('restores original URL after urlAtom changes', () => {
    const originalHref = window.location.href
    const frame = setupStorybookUrl()

    frame.run(() => {
      // Change the routing state
      urlAtom.set(new URL('https://example.com/new-page'))

      // The internal state should reflect the new URL
      expect(urlAtom().pathname).toBe('/new-page')

      // But the browser URL should be restored to original
      expect(window.location.href).toBe(originalHref)
    })
  })

  test('navigates to initialPath', () => {
    const frame = setupStorybookUrl('dashboard')

    frame.run(() => {
      expect(urlAtom().pathname).toBe('/dashboard')
    })
  })

  test('runs beforeNavigate inside the frame before navigation', () => {
    let pathnameDuringSetup: string | undefined

    const frame = setupStorybookUrl('dashboard', () => {
      // Navigation has not happened yet — loaders will see state set here
      pathnameDuringSetup = urlAtom().pathname
    })

    expect(pathnameDuringSetup).toBe('/')
    frame.run(() => {
      expect(urlAtom().pathname).toBe('/dashboard')
    })
  })

  test('state set in beforeNavigate is scoped to the returned frame', () => {
    const marker = atom<string | null>(null, 'marker')

    const frame = setupStorybookUrl('', () => {
      marker.set('from-setup')
    })

    frame.run(() => {
      expect(marker()).toBe('from-setup')
    })
  })

  test('accepts a path with a slash at the start', () => {
    const frame = setupStorybookUrl('/dashboard')

    frame.run(() => {
      expect(urlAtom().origin).toBe(window.location.origin)
      expect(urlAtom().pathname).toBe('/dashboard')
    })
  })

  test('restores the frame URL once for each change, also after many stories', () => {
    setupStorybookUrl()
    const frame = setupStorybookUrl()
    frame.run(notify)
    const replaceState = vi.spyOn(window.history, 'replaceState')

    frame.run(() => {
      urlAtom.go('/third')
      notify()
    })

    expect(replaceState).toHaveBeenCalledTimes(1)
    replaceState.mockRestore()
  })

  test('keeps an address inside a query parameter', () => {
    const frame = setupStorybookUrl('login?next=https://example.com/path')

    expect(frame.run(() => urlAtom().searchParams.get('next'))).toBe(
      'https://example.com/path',
    )
  })

  test('a removed story does not follow links', async () => {
    const link = document.createElement('a')
    link.href = '/users'
    link.addEventListener('click', (event) => event.preventDefault())
    document.body.append(link)
    const path = () => frame.run(() => urlAtom().pathname)

    const frame = setupStorybookUrl('login')
    link.click()
    expect(path()).toBe('/users')

    frame.run(() => urlAtom.go('/login'))
    frame.run(() => urlAtom.init.abort())
    link.click()
    expect(path()).toBe('/login')
    link.remove()
  })
})
