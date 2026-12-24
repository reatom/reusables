import { atom } from '@reatom/core'
import { withEveryFrame } from './with-every-frame'

export const meter = atom<HTMLProgressElement | null>(null, 'meter').extend(
  withEveryFrame((node, time) => {
    node.value = (time % 2000) / 2000
  }),
)

export function watch(node: HTMLProgressElement) {
  meter.set(node)
  return () => meter.set(null)
}
