# reatomPressed

Hold a key to pan an image. While you hold it, press the Zoom button.
Release the button and Pan takes over again.

## `reatomPressed<Value>(name)`

### Parameters

`name` names the computed atom and gives its actions a common prefix.
`Value` is the type of the value each input holds.

### Returns

The atom reads as a `readonly Value[]`, newest press first. It starts empty.
Two inputs can hold the same value. Each gets its own entry.

- `press(id, value)` adds a new source and returns `true`. If the source is
  already down, it returns `false` and keeps the original value and order.
- `release(id)` removes that source. An unknown ID has no effect.
- `release()` clears all sources.

Use a string or number for each source ID. For example, use
`KeyboardEvent.code` for keys and `PointerEvent.pointerId` for pointers.

### Example

```ts
import { reatomPressed } from '#reatom/factory/reatom-pressed'

const held = reatomPressed<'Pan' | 'Zoom'>('held')

held.press('KeyP', 'Pan') // true
held.press(7, 'Zoom') // true
held.press('KeyP', 'Pan') // false on key repeat
held() // ['Zoom', 'Pan']

held.release(7)
held() // ['Pan']
held.release()
held() // []
```

### Browser events

Call `press` on `keydown` and `pointerdown`. Capture the pointer so the
button receives `pointerup` even if the pointer moves outside it.
Release the source on `keyup`, `pointerup` or `pointercancel`.
Call `release()` when the window loses focus. The browser can miss a
release while another window has focus.
