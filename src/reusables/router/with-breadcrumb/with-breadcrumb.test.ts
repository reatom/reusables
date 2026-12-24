import {
  atom,
  noop,
  reatomRoute,
  sleep,
  urlAtom,
  withResolvers,
  wrap,
} from '@reatom/core'
import {
  afterEach,
  describe,
  expect,
  expectTypeOf,
  subscribe,
  test,
} from 'test'

import { breadcrumbs, withBreadcrumb } from './with-breadcrumb'

/** Opens a path without the History API. */
const open = (path: string) => {
  urlAtom.sync.set(() => noop)
  urlAtom.set(new URL(path, 'http://localhost'))
}

const labels = () => breadcrumbs().map(({ label }) => label)

// Core keeps the routes outside of the Reatom context.
afterEach(() => {
  for (const name in urlAtom.routes) delete urlAtom.routes[name]
})

describe('withBreadcrumb', () => {
  test('shows the matching routes with their links', () => {
    reatomRoute('').extend(withBreadcrumb('Home'))
    const users = reatomRoute('users').extend(withBreadcrumb('Users'))
    users
      .reatomRoute(':userId')
      .extend(withBreadcrumb(({ userId }) => `User ${userId}`))
      .reatomRoute('edit')
      .extend(withBreadcrumb('Edit'))
    reatomRoute('settings').extend(withBreadcrumb('Settings'))

    open('/users/42/edit?tab=name#top')
    expect(breadcrumbs()).toEqual([
      { label: 'Home', href: '/' },
      { label: 'Users', href: '/users' },
      { label: 'User 42', href: '/users/42' },
      { label: 'Edit', href: '/users/42/edit' },
    ])

    open('/settings')
    expect(labels()).toEqual(['Home', 'Settings'])
  })

  test('takes the order from the path, not from the calls', () => {
    const user = reatomRoute('users/:userId')
    const users = reatomRoute('users')
    const layout = reatomRoute({}, 'layout')
    const home = layout.reatomRoute('')

    user.extend(withBreadcrumb('User'))
    home.extend(withBreadcrumb('Home'))
    users.extend(withBreadcrumb('Users'))

    open('/users/42')
    expect(labels()).toEqual(['Home', 'Users', 'User'])
  })

  test('skips routes without a name', () => {
    reatomRoute('app')
      .reatomRoute('users')
      .reatomRoute(':userId')
      .extend(withBreadcrumb('User'))

    open('/app/users/42')
    expect(breadcrumbs()).toEqual([{ label: 'User', href: '/app/users/42' }])
  })

  test('keeps the address of params that the route converts', () => {
    const user = reatomRoute({
      path: 'users/:userId',
      params: ({ userId }: { userId: string }) =>
        /^\d+$/.test(userId) ? { userId: Number(userId) } : null,
    }).extend(
      withBreadcrumb(({ userId }) => {
        expectTypeOf(userId).toEqualTypeOf<number>()
        return `#${userId + 1}`
      }),
    )
    user.reatomRoute('files/:file').extend(withBreadcrumb(({ file }) => file))

    open('/users/007/files/a%2Fb')
    expect(breadcrumbs()).toEqual([
      { label: '#8', href: '/users/007' },
      { label: 'a/b', href: '/users/007/files/a%2Fb' },
    ])

    open('/users/new')
    expect(breadcrumbs()).toEqual([])
  })

  test('follows the atoms that the label reads', () => {
    const locale = atom('en', 'locale')
    reatomRoute('users').extend(
      withBreadcrumb(() => (locale() === 'en' ? 'Users' : 'Benutzer')),
    )

    open('/users')
    expect(labels()).toEqual(['Users'])
    locale.set('de')
    expect(labels()).toEqual(['Benutzer'])
  })

  test('has no label while the data loads', async () => {
    const requests: Record<
      string,
      ReturnType<typeof withResolvers<string>>
    > = {}
    reatomRoute({
      path: 'users/:userId',
      loader: ({ userId }) =>
        (requests[userId] = withResolvers<string>()).promise,
    }).extend(
      withBreadcrumb(({ userId }, { loader }) => {
        const { isFulfilled, isRejected } = loader.status()
        if (isRejected) return `User ${userId}`
        return isFulfilled ? loader.data() : undefined
      }),
    )

    open('/users/1')
    const listener = subscribe(breadcrumbs)
    expect(labels()).toEqual([undefined])
    requests[1]!.resolve('Ada')
    await wrap(sleep())
    expect(labels()).toEqual(['Ada'])

    // The loader still has the data of the first user.
    listener.mockClear()
    open('/users/2')
    expect(labels()).toEqual([undefined])
    requests[2]!.reject(new Error('404'))
    await wrap(sleep())
    expect(labels()).toEqual(['User 2'])
    expect(listener.mock.calls.flat(2)).not.toContainEqual({
      label: 'Ada',
      href: '/users/2',
    })
    listener.unsubscribe()
  })

  test('finds a route that is added before its navigation', () => {
    reatomRoute('').extend(withBreadcrumb('Home'))
    open('/')
    const { unsubscribe } = subscribe(breadcrumbs)

    reatomRoute('late').extend(withBreadcrumb('Late'))
    open('/late')
    expect(labels()).toEqual(['Home', 'Late'])
    unsubscribe()
  })

  test('keeps the same state when only the search changes', () => {
    reatomRoute('users').extend(withBreadcrumb('Users'))
    open('/users')
    const state = breadcrumbs()
    open('/users?page=2')
    expect(breadcrumbs()).toBe(state)
  })
})
