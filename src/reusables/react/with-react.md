# withReact

Atom/action extension that adds a `.useReact()` hook to any target.

`useReact` delegates to `useAtom` for atoms and `useAction` for actions from `@reatom/react`.

## `withReact()`

Adds `useReact` to atoms and actions.

### Returns

Extension that adds:

| Target   | Property   | Type                                  |
| -------- | ---------- | ------------------------------------- |
| Atom     | `useReact` | `() => [State, Update]`               |
| Computed | `useReact` | `() => [State, undefined]`            |
| Action   | `useReact` | `() => (...params: Params) => Result` |

For atoms and computeds, `useReact` returns the first two entries of the `useAtom` tuple.

### Example

```tsx
import { action, atom } from '@reatom/core'
import { reatomComponent } from '@reatom/react'
import { withReact } from '#reatom/extension/with-react'

const count = atom(0, 'count').extend(withReact())
const increment = action(() => count.set(count() + 1), 'increment').extend(
  withReact(),
)

export const Counter = reatomComponent(() => {
  const [countValue] = count.useReact()
  const incrementClick = increment.useReact()

  return <button onClick={incrementClick}>{countValue}</button>
}, 'Counter')
```

### Global setup (Zustand-style API)

You can make `useReact` available on every atom and action with `addGlobalExtension`.
This gives you a zustand-like experience where each atom acts like a store with
a built-in hook, while keeping Reatom's perfect logging, composable atoms, and
the rest of the ecosystem.

Import `setup.ts` before the modules that create your atoms and actions.
See the [setup guide](https://reatom.dev/start/tooling/).

```ts
import { addGlobalExtension } from '@reatom/core'
import { withReact } from '#reatom/extension/with-react'

addGlobalExtension((target) => target.extend(withReact()))
```

In the same file, add module augmentation for TypeScript:

```ts
import type { AtomSetter } from '#reatom/extension/with-react'

declare module '@reatom/core' {
  interface Atom<State, Params extends any[]> {
    useReact: () => [State, AtomSetter<State, Params>]
  }

  interface Computed<State> {
    useReact: () => [State, undefined]
  }

  interface Action<Params extends any[], Payload> {
    useReact: () => (...params: Params) => Payload
  }
}
```

Now you can use atoms like zustand stores:

```tsx
import { action, atom } from '@reatom/core'

const count = atom(0, 'count')
const increment = action(() => count.set(count() + 1), 'increment')

export const Counter = () => {
  const [countValue] = count.useReact()
  const incrementClick = increment.useReact()

  return <button onClick={incrementClick}>{countValue}</button>
}
```
