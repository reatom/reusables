import { noop, reatomRoute, sleep, urlAtom, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../../site/demo'
import { breadcrumbs, withBreadcrumb } from './with-breadcrumb'

const paths = ['/users', '/users/1', '/users/2/edit']

export default defineDemo({
  hint: 'Press a path. The name of the user comes from the loader of the route.',
  usage: `const usersRoute = reatomRoute('users').extend(withBreadcrumb('Users'))

const userRoute = usersRoute
  .reatomRoute({ path: ':userId', loader: loadUser })
  .extend(
    withBreadcrumb((_params, { loader }) =>
      loader.status().isFulfilled ? loader.data()?.name : undefined,
    ),
  )

breadcrumbs() // [{ label: 'Users', href: '/users' }, …]`,
  setup: () => {
    // The demo has its own URL: it does not read or change the page address.
    urlAtom.sync.set(() => noop)
    const go = (path: string) =>
      void urlAtom.set(new URL(path, 'https://example.com'))
    go('/users/1')

    const names: Record<string, string> = { 1: 'Ada', 2: 'Grace' }

    const homeRoute = reatomRoute('', 'home').extend(withBreadcrumb('Home'))
    const usersRoute = reatomRoute('users', 'users').extend(
      withBreadcrumb('Users'),
    )
    const userRoute = usersRoute
      .reatomRoute(
        {
          path: ':userId',
          loader: async ({ userId }) => {
            await wrap(sleep(700))
            return { name: names[userId] }
          },
        },
        'user',
      )
      .extend(
        withBreadcrumb((_params, { loader }) =>
          loader.status().isFulfilled ? loader.data()?.name : undefined,
        ),
      )
    const editRoute = userRoute
      .reatomRoute('edit', 'edit')
      .extend(withBreadcrumb('Edit'))

    const Trail = reatomComponent(() => {
      const items = breadcrumbs()
      return (
        <nav className="demo-row" aria-label="Breadcrumbs">
          {items.map(({ label = '…', href }, index) =>
            index === items.length - 1 ? (
              <strong key={href} aria-current="page">
                {label}
              </strong>
            ) : (
              <button
                key={href}
                type="button"
                title={href}
                onClick={wrap(() => go(href))}
              >
                {label}
              </button>
            ),
          )}
        </nav>
      )
    }, 'BreadcrumbTrail')

    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <Trail />
          <dl className="demo-state">
            <dt>
              <code>urlAtom().pathname</code>
            </dt>
            <dd>
              <output>{urlAtom().pathname}</output>
            </dd>
          </dl>
          <div className="demo-row" role="group" aria-label="Go to a path">
            {paths.map((path) => (
              <button
                key={path}
                type="button"
                data-primary
                onClick={wrap(() => go(path))}
              >
                {path}
              </button>
            ))}
          </div>
        </div>
      ),
      'BreadcrumbView',
    )

    return {
      View,
      trace: [
        homeRoute.breadcrumb,
        usersRoute.breadcrumb,
        userRoute.breadcrumb,
        editRoute.breadcrumb,
      ],
      source: [
        {
          text: '.flatMap((route) => route.breadcrumb() ?? [])',
          target: breadcrumbs,
        },
      ],
    }
  },
})
