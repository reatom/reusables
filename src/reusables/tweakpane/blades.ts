import {
  type Action,
  type AtomLike,
  isAction,
  isConnected,
  isWritableAtom,
  peek,
  withChangeHook,
  withConnectHook,
  wrap,
} from '@reatom/core'
import type { BladeApi } from '@tweakpane/core'
import type { BaseBladeParams, ButtonParams } from 'tweakpane'

import { type BladeRackApi, type Disposable, reatomDisposable } from './core'

/**
 * Extends an action to be triggered by a Tweakpane button.
 *
 * NOTE: You must subscribe to the action (e.g., using `getCalls` in an effect)
 * to ensure the binding is created and active.
 *
 * @example
 *   const pane = reatomPane({ name: 'controls' })
 *   const doThing = action(() => ...).extend(withButton({ title: 'Do Thing' }, pane))
 *   // Required to activate the binding:
 *   effect(() => getCalls(doThing))
 *
 * @param params - Button configuration
 * @param parent - Parent blade rack
 */
export const withButton =
  (params: ButtonParams, parent: AtomLike<BladeRackApi>) =>
  <Params extends any[], Payload>(
    // Optional parameters are fine: a click gives no values.
    target: Action<Params, Payload> & ([] extends Params ? unknown : never),
  ) => {
    const buttonAtom = reatomDisposable(() => {
      const btnApi = parent().addButton(params)
      // Without the event: the action has no parameters.
      btnApi.on(
        'click',
        wrap(() => void (target as Action)()),
      )
      return btnApi
    }, `${parent.name}.${target.name}.button`)

    target.extend(withConnectHook(() => buttonAtom.subscribe()))

    return { button: buttonAtom }
  }

const updating = new WeakSet<object>()

/** Whether the atom, and not the user, changes the value of the blade now. */
export const isBladeUpdating = (bladeApi: object) => updating.has(bladeApi)

/** Sets the value of a blade without a write back to its atom. */
export const setBladeValue = <Value>(
  bladeApi: { value: Value },
  value: Value,
) => {
  updating.add(bladeApi)
  try {
    bladeApi.value = value
  } finally {
    updating.delete(bladeApi)
  }
}

/**
 * Generic extension to add any Tweakpane blade.
 *
 * A blade with a `value`, such as a slider or a list, starts at the state of
 * the atom and follows it. A `value` in `params` is used for the start
 * instead.
 *
 * @example
 *   const pane = reatomPane({ name: 'main' })
 *   const slider = atom(50).extend(
 *     withBlade({ view: 'slider', min: 0, max: 100 }, pane),
 *   )
 *
 * @param params - Blade definition
 * @param parent - Parent blade rack
 */
export const withBlade =
  <Api extends Disposable = BladeApi>(
    params: BaseBladeParams,
    parent: AtomLike<BladeRackApi>,
  ) =>
  <T extends AtomLike<unknown> | Action<unknown[], unknown>>(target: T) => {
    // `isWritableAtom` is true for an action too, and a read of it is a call.
    const hasState = !isAction(target) && isWritableAtom(target)

    const bladeAtom = reatomDisposable(() => {
      const parentApi = parent()
      const state = hasState ? peek(target) : undefined
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const bladeApi = parentApi.addBlade(
        state == null ? params : { value: state, ...params },
      ) as any

      if (isAction(target)) {
        bladeApi.on('click', wrap(target))
      } else if (isWritableAtom(target)) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        bladeApi.on(
          'change',
          wrap((ev: any) => {
            if (!isBladeUpdating(bladeApi)) target.set(ev.value)
          }),
        )
      }

      return bladeApi as Api
    }, `${parent.name}.${target.name}.blade`)

    target.extend(withConnectHook(() => bladeAtom.subscribe()))
    if (hasState) {
      target.extend(
        withChangeHook((state) => {
          if (!isConnected(bladeAtom)) return
          const bladeApi = bladeAtom() as unknown as { value: unknown }
          if ('value' in bladeApi && bladeApi.value !== state) {
            setBladeValue(bladeApi, state)
          }
        }),
      )
    }

    return { blade: bladeAtom }
  }
