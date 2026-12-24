import {
  bind,
  context,
  memoKey,
  named,
  withChangeHook,
  type Atom,
  type AtomState,
  type Ext,
} from '@reatom/core'

export const withEveryFrame = <Target extends Atom<Element | null>>(
  step: (node: NonNullable<AtomState<Target>>, time: number) => void,
): Ext<Target> => {
  const key = named('everyFrame')
  return withChangeHook<Target>((node) => {
    // The same element atom can be mounted in several Reatom contexts.
    const loop = memoKey<{ id: number | null }>(key, () => ({ id: null }))
    if (loop.id !== null) cancelAnimationFrame(loop.id)
    loop.id = null
    if (!node || typeof requestAnimationFrame === 'undefined') return
    const frame = context()
    const root = frame.root
    const tick = bind((time: number) => {
      if (frame.root !== root) return
      const current = loop.id
      step(node, time)
      // A step can detach or replace its own element.
      if (loop.id === current) loop.id = requestAnimationFrame(tick)
    }, frame)
    loop.id = requestAnimationFrame(tick)
  })
}
