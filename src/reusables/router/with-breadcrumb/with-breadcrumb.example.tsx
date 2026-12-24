import { reatomRoute, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { breadcrumbs, withBreadcrumb } from './with-breadcrumb'

// The pattern of the home route is `/`, so it is the first breadcrumb everywhere.
export const homeRoute = reatomRoute('').extend(withBreadcrumb('Home'))

export const usersRoute = reatomRoute('users').extend(withBreadcrumb('Users'))

export const userRoute = usersRoute
  .reatomRoute({
    path: ':userId',
    loader: async ({ userId }): Promise<{ name: string }> => {
      const response = await wrap(fetch(`/api/users/${userId}`))
      if (!response.ok) throw new Error(`User ${userId}: ${response.status}`)
      return wrap(response.json())
    },
  })
  .extend(
    withBreadcrumb(({ userId }, { loader }) => {
      const { isFulfilled, isRejected } = loader.status()
      if (isRejected) return `User ${userId}`
      return isFulfilled ? loader.data()?.name : undefined
    }),
  )

// /users/42/edit: Home / Users / Ada Lovelace / Edit
export const userEditRoute = userRoute
  .reatomRoute('edit')
  .extend(withBreadcrumb('Edit'))

export const Breadcrumbs = reatomComponent(() => {
  const items = breadcrumbs()
  return (
    <nav aria-label="Breadcrumbs">
      <ol>
        {items.map(({ label = 'Loading…', href }, index) => (
          <li key={index}>
            {index === items.length - 1 ? (
              <span aria-current="page">{label}</span>
            ) : (
              <a href={href}>{label}</a>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}, 'Breadcrumbs')
