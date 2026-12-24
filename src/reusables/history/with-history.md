# withHistory

Atom extension that tracks state history with configurable length.

## `withHistory(length?)`

Adds a `.history` computed atom that returns a tuple of `[currentState, ...previousStates]`.

### Parameters

| Parameter | Type     | Default | Description                       |
| --------- | -------- | ------- | --------------------------------- |
| `length`  | `number` | `2`     | Number of previous states to keep |

### Returns

Extension that adds:

| Property  | Type                                           | Description                           |
| --------- | ---------------------------------------------- | ------------------------------------- |
| `history` | `Computed<[current: State, ...past: State[]]>` | Computed with current and past states |

### Example

```ts
import { atom, wrap } from '@reatom/core'
import { withHistory } from '#reatom/extension/with-history'

const counter = atom(0, 'counter').extend(withHistory(3))

counter.history.subscribe((values) => console.log(values)) // [0]

// Three clicks later: [1, 0], then [2, 1, 0], then [3, 2, 1, 0]
button.onclick = wrap(() => counter.set((value) => value + 1))
```

### What is recorded

- While `.history` is connected, each update is recorded by itself. Connected
  means that something subscribes to it or reads it in a connected computed,
  effect or component.
- Without a connection, a value is recorded only when you read `.history()`.
- Several `set` calls in one tick are one update: the last value is recorded, or
  nothing if it equals the value before them.
- This is not undo. `counter.set(previous)` records the old value as a new one,
  so a second step back returns to the value you left.

### Tracking changes over time

```ts
const temperature = atom(20, 'temperature').extend(withHistory(5))

effect(() => {
  const [current, ...previous] = temperature.history()
  const all = [current, ...previous]
  const avg = all.reduce((a, b) => a + b, 0) / all.length
  console.log(`Current: ${current}°C, Average: ${avg.toFixed(1)}°C`)
})

// Each update must be in its own tick: three `set` calls in a row record only 23.
sensor.onreading = wrap(() => temperature.set(sensor.value))
```

### Notes

- History length does not include the current state (e.g., `length=2` keeps current + 2 previous = 3 total)
- Works with any state type (primitives, objects, arrays)
- Read `history()` after each `set` to record every value, also without a connection
