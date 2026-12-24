# Tweakpane Integration

Reactive bindings for [Tweakpane](https://tweakpane.github.io/docs/) — a compact GUI for fine-tuning values and monitoring data. This integration manages Tweakpane's lifecycle automatically through Reatom's subscription model.

## Installation

This integration requires three packages:

```bash
npm install tweakpane @tweakpane/core @tweakpane/plugin-essentials
```

## Core Concepts

All Tweakpane resources (panes, folders, bindings) are wrapped in computed atoms that:

- Create the resource when subscribed to. A read such as `pane()` creates it too, and without a subscriber nothing disposes it
- Automatically dispose when unsubscribed
- Support reactive updates

## API Reference

### `reatomPane(params)`

Creates a reactive Tweakpane instance.

```ts
import { reatomPane } from '#reatom/tweakpane'

const pane = reatomPane({ name: 'settings', title: 'Settings' })

// Activate by subscribing
pane.subscribe()
```

### `reatomPaneFolder(params, parent)`

Creates a collapsible folder inside a pane.

```ts
const folder = reatomPaneFolder({ title: 'Transform' }, pane)
```

### `reatomPaneTab(pages, parent)`

Creates a tabbed interface.

```ts
const tabs = reatomPaneTab(['General', 'Advanced'], pane)
// Access pages
const generalPage = tabs.pages[0]
```

### `withBinding(params, parent)`

Extension that creates a two-way binding between an atom and a Tweakpane control.

```ts
import { atom } from '@reatom/core'
import { withBinding } from '#reatom/tweakpane'

const speed = atom(1.0, 'speed').extend(
  withBinding({ label: 'Speed', min: 0, max: 10 }, pane),
)

// Subscribe to activate the binding
speed.subscribe((v) => console.log('Speed:', v))
```

A `computed` works too, as a monitor: `withBinding({ readonly: true }, pane)`.

**Automatic view detection**: Tweakpane automatically chooses the appropriate control based on the initial value:

| Value Type             | Control       |
| ---------------------- | ------------- |
| `number`               | Slider/Number |
| `boolean`              | Checkbox      |
| `string`               | Text input    |
| `#rrggbb`              | Color picker  |
| `{ x, y }` / `{x,y,z}` | Point editor  |
| `reatomEnum`           | Dropdown      |

### `withButton(params, parent)`

Extension that triggers an action from a button.

```ts
import { action, effect, getCalls } from '@reatom/core'
import { withButton } from '#reatom/tweakpane'

const reset = action(() => {
  // reset logic
}, 'reset').extend(withButton({ title: 'Reset' }, pane))

// Must subscribe to activate
effect(() => getCalls(reset))
```

A click calls the action without parameters.

### `withBlade(params, parent)`

Extension that adds any other Tweakpane blade. A blade with a `value`, such as a slider or a list, starts at the state of the atom and follows it.

```ts
const volume = atom(50, 'volume').extend(
  withBlade({ view: 'slider', label: 'Volume', min: 0, max: 100 }, pane),
)
```

### `withCubicBezier(params, parent)`

Extension that edits a curve. The state is the control points of the CSS `cubic-bezier()`.

```ts
const ease = atom<CubicBezierValue>([0.4, 0, 0.2, 1], 'ease').extend(
  withCubicBezier({ label: 'Ease' }, pane),
)
```

### `reatomFpsGraph(params, parent)`

Creates an FPS monitoring graph.

```ts
import { reatomFpsGraph } from '#reatom/tweakpane'

const fps = reatomFpsGraph({ label: 'FPS' }, pane)
fps.subscribe()

function render() {
  fps().begin()
  // ... render ...
  fps().end()
  requestAnimationFrame(render)
}
```

## Complete Example

```ts
import { action, atom, effect, reatomEnum, getCalls } from '@reatom/core'
import {
  reatomPane,
  reatomPaneFolder,
  withBinding,
  withButton,
} from '#reatom/tweakpane'

// Create pane
const pane = reatomPane({ name: 'game', title: 'Game Settings' })

// Basic values
const speed = atom(1.0, 'speed').extend(
  withBinding({ label: 'Speed', min: 0, max: 10 }, pane),
)

const color = atom('#ff0000', 'color').extend(
  withBinding({ label: 'Color' }, pane),
)

const difficulty = reatomEnum(['easy', 'medium', 'hard'], 'difficulty').extend(
  withBinding({ label: 'Difficulty' }, pane),
)

// Folder for transforms
const transform = reatomPaneFolder({ title: 'Transform' }, pane)

const position = atom({ x: 0, y: 0 }, 'position').extend(
  withBinding({ label: 'Position' }, transform),
)

const scale = atom(1.0, 'scale').extend(
  withBinding({ label: 'Scale', min: 0.1, max: 5 }, transform),
)

// Reset button
const reset = action(() => {
  speed.set(1.0)
  position.set({ x: 0, y: 0 })
  scale.set(1.0)
}, 'reset').extend(withButton({ title: 'Reset All' }, pane))

// Activate everything
speed.subscribe()
color.subscribe()
difficulty.subscribe()
position.subscribe()
scale.subscribe()
effect(() => getCalls(reset))
```

## Lifecycle Management

Resources are automatically disposed when their atoms are unsubscribed:

```ts
const pane = reatomPane({ name: 'temp' })
const unsub = pane.subscribe()

// Later: disposes the pane and all its children
unsub()
```

This integrates seamlessly with Reatom's `effect` for component-scoped GUIs.
