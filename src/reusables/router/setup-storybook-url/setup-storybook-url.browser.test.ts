import { atom, notify, urlAtom } from '@reatom/core'
import { describe, test, beforeEach, expect, vi } from 'test'

import { catchStoryLinks, setupStorybookUrl } from './setup-storybook-url'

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

  test('keeps the address after urlAtom changes', () => {
    const originalHref = window.location.href
    const frame = setupStorybookUrl()

    frame.run(() => {
      // Change the routing state
      urlAtom.set(new URL('https://example.com/new-page'))

      // The internal state should reflect the new URL
      expect(urlAtom().pathname).toBe('/new-page')

      // But the browser URL should not change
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

  test('never writes to the browser history', () => {
    const push = vi.spyOn(window.history, 'pushState')
    const replace = vi.spyOn(window.history, 'replaceState')

    const frame = setupStorybookUrl('first')
    frame.run(() => {
      urlAtom.go('/second')
      notify()
    })

    expect(push).not.toHaveBeenCalled()
    expect(replace).not.toHaveBeenCalled()
    push.mockRestore()
    replace.mockRestore()
  })

  test('keeps an address inside a query parameter', () => {
    const frame = setupStorybookUrl('login?next=https://example.com/path')

    expect(frame.run(() => urlAtom().searchParams.get('next'))).toBe(
      'https://example.com/path',
    )
  })

  test('a link changes only its own story', () => {
    const push = vi.spyOn(window.history, 'pushState')
    const addStory = (path: string) => {
      const container = document.createElement('div')
      container.innerHTML = '<a href="/next"><b>Next</b></a>'
      document.body.append(container)
      const frame = setupStorybookUrl(path, () => void urlAtom())
      const stop = catchStoryLinks(frame, container)
      return {
        click: () => container.querySelector('b')!.click(),
        path: () => frame.run(() => urlAtom().pathname),
        remove: () => (stop(), container.remove()),
      }
    }
    const [first, second] = [addStory('one'), addStory('two')]

    first.click()

    expect([first.path(), second.path()]).toEqual(['/next', '/two'])
    expect(push).not.toHaveBeenCalled()
    first.remove()
    second.remove()
    push.mockRestore()
  })

  test('a removed story does not follow links', () => {
    const link = document.createElement('a')
    link.href = '/users'
    link.addEventListener('click', (event) => event.preventDefault())
    document.body.append(link)
    const frame = setupStorybookUrl('login')
    const stop = catchStoryLinks(frame, document.body)

    stop()
    link.click()

    expect(frame.run(() => urlAtom().pathname)).toBe('/login')
    link.remove()
  })

  test('a link starts from the route, and a prevented click does nothing', () => {
    const container = document.createElement('div')
    const link = document.createElement('a')
    container.append(link)
    document.body.append(container)
    const frame = setupStorybookUrl('users/42')
    const stop = catchStoryLinks(frame, container)
    const path = () => frame.run(() => urlAtom().pathname + urlAtom().search)

    link.href = '?tab=edit'
    link.click()
    expect(path()).toBe('/users/42?tab=edit')

    link.href = '/other'
    link.addEventListener('click', (event) => event.preventDefault())
    link.click()
    expect(path()).toBe('/users/42?tab=edit')

    stop()
    container.remove()
  })

  test('a story inside a story follows only its own links', () => {
    const [outer, inner] = [0, 1].map(() => document.createElement('div'))
    outer!.append(inner!)
    inner!.innerHTML = '<a href="next">Next</a>'
    document.body.append(outer!)
    const frames = [setupStorybookUrl('outer'), setupStorybookUrl('inner')]
    const stops = [
      catchStoryLinks(frames[0]!, outer!),
      catchStoryLinks(frames[1]!, inner!),
    ]

    inner!.querySelector('a')!.click()

    expect(frames.map((frame) => frame.run(() => urlAtom().pathname))).toEqual([
      '/outer',
      '/next',
    ])

    // One of two listeners of a container can go, and the other one works.
    catchStoryLinks(frames[1]!, inner!)()
    inner!.innerHTML = '<a href="/last">Last</a>'
    inner!.querySelector('a')!.click()
    expect(frames[1]!.run(() => urlAtom().pathname)).toBe('/last')
    for (const stop of stops) stop()
    outer!.remove()
  })

  test('leaves a wrong link, an SVG link and a foreign base alone', () => {
    const container = document.createElement('div')
    document.body.append(container)
    const frame = setupStorybookUrl('users/42')
    const stop = catchStoryLinks(frame, container)
    const onError = vi.fn((event: Event) => event.preventDefault())
    window.addEventListener('error', onError)
    // The last listener: it sees the result and stops the real navigation.
    const isCaught = (html: string) => {
      container.innerHTML = html
      let caught = false
      const last = (event: Event) => {
        caught = event.defaultPrevented
        event.preventDefault()
      }
      window.addEventListener('click', last, { once: true })
      container
        .querySelector('a')!
        .dispatchEvent(
          new MouseEvent('click', { bubbles: true, cancelable: true }),
        )
      return caught
    }

    expect(isCaught('<a href="/users">x</a>')).toBe(true)
    expect(isCaught('<a href="http://[">x</a>')).toBe(false)
    expect(
      isCaught('<svg><a target="_blank" href="/next"><text>x</text></a></svg>'),
    ).toBe(false)
    const base = document.createElement('base')
    base.href = 'https://example.org/docs/'
    document.head.append(base)
    expect(isCaught('<a href="next">x</a>')).toBe(false)
    base.remove()

    expect(frame.run(() => urlAtom().pathname)).toBe('/users')
    expect(onError).not.toHaveBeenCalled()
    window.removeEventListener('error', onError)
    stop()
    container.remove()
  })
})
