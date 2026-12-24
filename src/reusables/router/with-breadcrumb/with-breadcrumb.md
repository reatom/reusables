# withBreadcrumb

Names a route. The `breadcrumbs` atom lists the named routes that match the
current URL, so a header needs no list of pages and no nesting levels.

## `withBreadcrumb(label)`

### Parameters

| Parameter | Type                 | Description                                        |
| --------- | -------------------- | -------------------------------------------------- |
| `label`   | `string` or function | The name, or `(params, route)` that returns a name |

The function runs only while the route matches, and again when an atom that it
reads changes. Return `undefined` while the name is not known.

### Returns

An extension that adds `breadcrumb` to the route. This atom has
`{ label, href }`, or `null` while the route does not match.

## `breadcrumbs`

A computed atom with the breadcrumbs of all matching routes, from the pattern
with the fewest segments to the one with the most. Patterns with the same number
of segments keep the order in which the routes were created.

`href` is the part of the current pathname that the route matches. On
`/users/42/edit`, the breadcrumb of `users/:userId` links to `/users/42`.

### Example

```tsx
import { reatomRoute } from '@reatom/core'
import { reatomComponent } from '@reatom/react'
import { breadcrumbs, withBreadcrumb } from '#reatom/extension/with-breadcrumb'

const homeRoute = reatomRoute('').extend(withBreadcrumb('Home'))
const usersRoute = reatomRoute('users').extend(withBreadcrumb('Users'))
const userRoute = usersRoute
  .reatomRoute({ path: ':userId', loader: loadUser })
  .extend(
    withBreadcrumb((_params, { loader }) =>
      loader.status().isFulfilled ? loader.data()?.name : undefined,
    ),
  )

const Breadcrumbs = reatomComponent(
  () => (
    <nav aria-label="Breadcrumbs">
      {breadcrumbs().map(({ label = 'Loading…', href }) => (
        <a key={href} href={href}>
          {label}
        </a>
      ))}
    </nav>
  ),
  'Breadcrumbs',
)
```

### Notes

- Check `loader.status().isFulfilled` before you read `loader.data()`. After a
  move from user 1 to user 2, `data()` has user 1 until the request ends, and
  keeps it when the request fails.
- `href` has no search params. A link back to `/users?page=2` goes to `/users`.
- With `setupHashUrl`, pass `href` through `pathToHash` in the view.
- `/users/new` matches both `users/new` and `users/:userId`, so both are in the
  trail. The `outlet()` of their parent has both too. Reject `new` in the `params` of
  `users/:userId`.
- A route from a lazy module appears after the next change of the URL. Load the
  module before you navigate to its route.
