# reatomHtmlRef

Store a mounted HTML element in an atom with a stable React ref callback.

## `reatomHtmlRef<Element>(name?)`

### Parameters

Use an HTML element type such as `HTMLInputElement`. The default is `HTMLElement`. The optional name identifies the atom in logs.

### Returns

An atom that holds the element or `null`. Read `.ref` during a Reatom render and pass it to React. Each reader gets a stable callback bound to its own Reatom context. React calls it with the node on mount and with `null` on detach.

### Example

```tsx
import { wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'
import { reatomHtmlRef } from '#reatom/factory/reatom-html-ref'

const search = reatomHtmlRef<HTMLInputElement>('search')

export const Search = reatomComponent(
  () => (
    <div>
      <input aria-label="Search" ref={search.ref} />
      <button type="button" onClick={wrap(() => search()?.focus())}>
        Focus search
      </button>
    </div>
  ),
  'Search',
)
```

### Notes

Use one atom per mounted element. Two elements in one context would write to the same atom. You can extend it with `withResizeObserver()` to track the element's size.
