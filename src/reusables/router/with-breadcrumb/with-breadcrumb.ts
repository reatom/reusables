import {
  type AtomState,
  type Computed,
  computed,
  type Ext,
  type RouteAtom,
  urlAtom,
  withMemo,
} from '@reatom/core'

export interface Breadcrumb {
  /** `undefined` while the name is not known. */
  label: string | undefined
  /** The part of the current pathname that the route matches. */
  href: string
}

export interface BreadcrumbExt {
  /** `null` while the route does not match. */
  breadcrumb: Computed<Breadcrumb | null>
}

type AnyRoute = RouteAtom<any, any, any, any, any, any, any, any>

const split = (path: string) => path.split('/').filter(Boolean)

/**
 * Route extension that names the route in `breadcrumbs`.
 *
 * @example
 *   const usersRoute = reatomRoute('users').extend(withBreadcrumb('Users'))
 *   const userRoute = usersRoute
 *     .reatomRoute({ path: ':userId', loader: loadUser })
 *     .extend(
 *       withBreadcrumb((_params, { loader }) =>
 *         loader.status().isFulfilled ? loader.data()?.name : undefined,
 *       ),
 *     )
 */
export const withBreadcrumb =
  <Target extends AnyRoute>(
    label:
      | string
      | ((
          params: NonNullable<AtomState<Target>>,
          route: Target,
        ) => string | undefined),
  ): Ext<Target, BreadcrumbExt> =>
  (target) => ({
    breadcrumb: computed(() => {
      const params = target()
      if (!params) return null
      const parts = split(urlAtom().pathname)
      return {
        label: typeof label === 'string' ? label : label(params, target),
        href: `/${parts.slice(0, split(target.pattern).length).join('/')}`,
      }
    }, `${target.name}.breadcrumb`).extend(withMemo()),
  })

/**
 * The breadcrumbs of all matching routes, the pattern with the fewest segments
 * first.
 */
export const breadcrumbs = computed(() => {
  // `urlAtom.routes` is a plain object: a new URL makes this read new routes.
  urlAtom()
  return Object.values(urlAtom.routes)
    .filter(
      (route): route is RouteAtom & BreadcrumbExt => 'breadcrumb' in route,
    )
    .sort((a, b) => split(a.pattern).length - split(b.pattern).length)
    .flatMap((route) => route.breadcrumb() ?? [])
}, 'breadcrumbs').extend(withMemo())
