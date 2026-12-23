import {
  isAction,
  type Action,
  type Atom,
  type AtomLike,
  type AtomState,
  type Ext,
} from '@reatom/core'
import { useAction, useAtom } from '@reatom/react'

export interface ReactAtomExt<Target extends AtomLike> {
  /** The state, and the setter of an atom. A computed has no setter. */
  useReact: () => [
    state: AtomState<Target>,
    set: Target extends Atom<any, infer Params>
      ? (...params: Params) => AtomState<Target>
      : undefined,
  ]
}

export interface ReactActionExt<Params extends any[], Payload> {
  /** The action, bound to the context of the component. */
  useReact: () => (...params: Params) => Payload
}

export type ReactExt<Target extends AtomLike> =
  Target extends Action<infer Params, infer Payload>
    ? ReactActionExt<Params, Payload>
    : ReactAtomExt<Target>

/**
 * Adds a `useReact` hook to an atom, a computed or an action.
 *
 * @example
 *   const count = atom(0, 'count').extend(withReact())
 *   const [value, setValue] = count.useReact()
 */
export const withReact =
  <Target extends AtomLike>(): Ext<Target, ReactExt<Target>> =>
  (target) => {
    const useReact = isAction(target)
      ? () => useAction(target)
      : () => useAtom(target).slice(0, 2)
    return { useReact } as unknown as ReactExt<Target>
  }
