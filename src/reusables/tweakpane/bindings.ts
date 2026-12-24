import {
  type AtomLike,
  type EnumAtom,
  type Frame,
  isConnected,
  isWritableAtom,
  top,
  withChangeHook,
  withConnectHook,
  wrap,
} from '@reatom/core'
import type { Formatter } from '@tweakpane/core'
import type { BindingParams, ListParamsOptions } from 'tweakpane'

import { type BladeRackApi, reatomDisposable } from './core'

const isEnumAtom = (target: AtomLike<unknown>): target is EnumAtom<string> =>
  'enum' in target && typeof target.enum === 'object' && target.enum !== null

const toBindingObject = <T>(
  target: AtomLike<T>,
  frame: Frame,
  isRefreshing: () => boolean,
) => {
  // Tweakpane writes into an object value, so it gets a copy of the state.
  let state: T
  let copy: T
  return {
    get value() {
      const current = frame.run(target)
      if (typeof current !== 'object' || current === null) return current
      if (state !== current) {
        state = current
        copy = { ...current }
      }
      return copy
    },
    set value(v: T) {
      if (!isRefreshing() && isWritableAtom(target)) {
        frame.run(target.set, v)
      }
    },
  }
}

/**
 * Extends an atom with a two-way binding to a Tweakpane control. A computed
 * binds one way: use it with `readonly: true`.
 *
 * Automatically detects `atom.enum` property to create dropdown lists.
 *
 * This relies on Tweakpane's internal matching algorithms to determine the view
 * type (color, point, number, string, boolean, etc) based on the atom's initial
 * value.
 *
 * @example
 *   const pane = reatomPane({ name: 'settings' })
 *   const speed = atom(0.5).extend(
 *     withBinding({ label: 'Speed', min: 0, max: 1 }, pane),
 *   )
 *
 * @param bindingParams - Tweakpane binding configuration
 * @param parent - The parent blade rack (pane or folder)
 */
export const withBinding =
  <T>(
    bindingParams: Omit<BindingParams, 'options' | 'format'> & {
      options?: ListParamsOptions<T>
      format?: Formatter<T>
    },
    parent: AtomLike<BladeRackApi>,
  ) =>
  (target: AtomLike<T>) => {
    // Auto-detect enum atoms and generate options
    const params: BindingParams = isEnumAtom(target)
      ? { options: target.enum, ...bindingParams }
      : bindingParams

    // Tweakpane reports a refresh as a change. It must not go back to the atom.
    let isRefreshing = false

    const bindingAtom = reatomDisposable(() => {
      const parentApi = parent()

      const bindingObject = toBindingObject(
        target,
        top().root.frame,
        () => isRefreshing,
      )
      const bindingApi = parentApi.addBinding(bindingObject, 'value', params)
      bindingApi.on(
        'change',
        wrap(({ value }) => {
          // tweakpane mutates properties of binding object
          // so we need to create a new object in order to trigger reatom update
          if (
            typeof value === 'object' &&
            !isRefreshing &&
            isWritableAtom(target)
          ) {
            target.set({ ...value })
          }
        }),
      )
      return bindingApi
    }, `${parent.name}.${target.name}.binding`)

    target.extend(
      withConnectHook(() => bindingAtom.subscribe()),
      withChangeHook(() => {
        // A read without a connection would create a pane that nothing disposes.
        if (!isConnected(bindingAtom)) return
        const bindingApi = bindingAtom()
        isRefreshing = true
        try {
          bindingApi.refresh()
        } finally {
          isRefreshing = false
        }
      }),
    )

    return { binding: bindingAtom }
  }
