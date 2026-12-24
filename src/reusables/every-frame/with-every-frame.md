# withEveryFrame

Run a callback on each animation frame while an element is mounted.

## `withEveryFrame(step)`

### Parameters

`step(element, time)` receives the current element and the animation frame timestamp in milliseconds. Use the timestamp to keep motion independent of the display refresh rate.

### Returns

An extension for an element atom. Set the atom to a node to start on the next animation frame. A replacement cancels the previous loop. Set the atom to `null` to stop it.

### Example

```ts
import { atom } from '@reatom/core'
import { withEveryFrame } from '#reatom/extension/with-every-frame'

export const meter = atom<HTMLProgressElement | null>(null, 'meter').extend(
  withEveryFrame((node, time) => {
    node.value = (time % 2000) / 2000
  }),
)

export function watch(node: HTMLProgressElement) {
  meter.set(node)
  return () => meter.set(null)
}
```

### Notes

Start with `null`. The loop starts at a change of the atom, so an element as the initial state does not start it.

The loop follows the atom even without subscribers. Removing a node from the DOM alone does not clear the atom. A React callback ref can set it to `null` on detach. Without `requestAnimationFrame` the loop stays idle.

If `step` throws, the loop stops. Set the atom to a different element or detach and reattach the same element to restart it.
