import {
  type Atom,
  type AtomLike,
  isConnected,
  peek,
  withChangeHook,
  withConnectHook,
  wrap,
} from '@reatom/core'
import type { BaseInputParams } from '@tweakpane/core'
import { CubicBezier, type CubicBezierApi } from '@tweakpane/plugin-essentials'
import type { FpsGraphBladeApi } from '@tweakpane/plugin-essentials/dist/types/fps-graph/api/fps-graph'
import type { BaseBladeParams } from 'tweakpane'

import { withBinding } from './bindings'
import { withBlade } from './blades'
import {
  type BladeRackApi,
  isBladeUpdating,
  reatomDisposable,
  updateBlade,
} from './core'

/** Configuration for radio grid binding. */
export type RadioGridParams<T> = {
  groupName: string
  size: [number, number]
  cells: (x: number, y: number) => { title: string; value: T }
  label: string
} & BaseInputParams

/**
 * Creates a 2D grid of radio buttons.
 *
 * @param params - Grid configuration (group name, size, cells, etc.)
 * @param parent - Parent blade rack
 */
export const withRadioGrid = <T>(
  params: RadioGridParams<T>,
  parent: AtomLike<BladeRackApi>,
) => withBinding<T>({ view: 'radiogrid', ...params }, parent)

/** Configuration for button grid blade. */
export type ButtonGridParams = {
  size: [number, number]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cells: (x: number, y: number) => { title: string; [key: string]: any }
  label: string
} & BaseBladeParams

/**
 * Creates a 2D grid of buttons.
 *
 * @param params - Grid configuration
 * @param parent - Parent blade rack
 */
export const withButtonGrid = (
  params: ButtonGridParams,
  parent: AtomLike<BladeRackApi>,
) => withBlade({ view: 'buttongrid', ...params }, parent)

/** Configuration for cubic bezier blade. */
export type CubicBezierParams = {
  expanded?: boolean
  picker?: 'inline' | 'popup'
  label?: string
} & BaseBladeParams

/** The control points `x1, y1, x2, y2`, as in the CSS `cubic-bezier()`. */
export type CubicBezierValue = [number, number, number, number]

/**
 * Edits a cubic bezier curve. The state of the atom is the control points.
 *
 * @example
 *   const ease = atom<CubicBezierValue>([0.4, 0, 0.2, 1], 'ease').extend(
 *     withCubicBezier({ label: 'Ease' }, pane),
 *   )
 *
 * @param params - Editor configuration
 * @param parent - Parent blade rack
 */
export const withCubicBezier =
  (params: CubicBezierParams, parent: AtomLike<BladeRackApi>) =>
  (target: Atom<CubicBezierValue>) => {
    const bladeAtom = reatomDisposable(() => {
      const bladeApi = parent().addBlade({
        view: 'cubicbezier',
        ...params,
        value: peek(target),
      }) as unknown as CubicBezierApi
      bladeApi.on(
        'change',
        wrap(({ value }) => {
          if (!isBladeUpdating(bladeApi)) target.set(value.toObject())
        }),
      )
      return bladeApi
    }, `${parent.name}.${target.name}.blade`)

    target.extend(
      withConnectHook(() => bladeAtom.subscribe()),
      withChangeHook((state) => {
        if (!isConnected(bladeAtom)) return
        const bladeApi = bladeAtom()
        const current = bladeApi.value.toObject()
        if (state.some((value, index) => value !== current[index])) {
          updateBlade(bladeApi, () => {
            bladeApi.value = new CubicBezier(...state)
          })
        }
      }),
    )

    return { blade: bladeAtom }
  }

/** Configuration for FPS graph blade. */
export type FpsGraphParams = {
  rows?: number
  max?: number
  min?: number
  interval?: number
  label?: string
} & BaseBladeParams

/**
 * Creates a performance monitoring graph.
 *
 * @example
 *   const pane = reatomPane({ name: 'debug' })
 *   const fpsGraph = reatomFpsGraph({ label: 'FPS', interval: 500 }, pane)
 *   // In render loop:
 *   fpsGraph().begin()
 *   // ... render ...
 *   fpsGraph().end()
 *
 * @param params - Graph configuration
 * @param parent - Parent blade rack
 */
export const reatomFpsGraph = (
  params: FpsGraphParams,
  parent: AtomLike<BladeRackApi>,
) =>
  reatomDisposable(
    () =>
      parent().addBlade({
        view: 'fpsgraph',
        ...params,
      }) as unknown as FpsGraphBladeApi,
    `${parent.name}.fpsGraph`,
  )
