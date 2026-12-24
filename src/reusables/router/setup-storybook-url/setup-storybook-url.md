# setupStorybookUrl

Gives each story its own `urlAtom`. Routes, loaders and links work inside the story, and the address of the Storybook iframe does not change.

## `setupStorybookUrl(initialPath?, beforeNavigate?)`

Call in a Storybook decorator to set up routing per story.

### Parameters

| Parameter        | Type         | Default | Description                                                                                                                                      |
| ---------------- | ------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `initialPath`    | `string`     | `''`    | Optional path to navigate to after setup                                                                                                         |
| `beforeNavigate` | `() => void` | —       | Optional setup (e.g. auth state) executed inside the frame before navigation, so route matching and loaders run only once with the correct state |

### Returns

A context frame (`RootFrame`) for `reatomContext.Provider`. The call adds no listeners, so you can make a frame during a render, also in Strict Mode.

## `catchStoryLinks(frame, container)`

Makes the links inside `container` change the route of this story. Without it a click on a link leaves the story. Returns a function that removes the listener, so you can return it from an effect.

A link with a modifier key, `target="_blank"`, `rel="external"`, `download` or another origin works as usual. So does a link inside an SVG, and a link whose click handler calls `preventDefault()`.

The click must reach the document, as in an app with `urlAtom`. After `stopPropagation()` in a handler the link leaves the story.

### Example

```tsx
// .storybook/preview.tsx
import { reatomContext } from '@reatom/react'
import { useEffect, useMemo, useRef, type PropsWithChildren } from 'react'
import {
  catchStoryLinks,
  setupStorybookUrl,
} from '#reatom/utility/setup-storybook-url'

function ReatomDecorator({
  children,
  initialPath = '',
  authenticated = true,
}: PropsWithChildren<{ authenticated?: boolean; initialPath?: string }>) {
  const frame = useMemo(
    () =>
      setupStorybookUrl(initialPath, () => {
        // Runs before navigation so protected-route loaders see the
        // correct auth state on their first (and only) evaluation.
        authSessionAtom.set(authenticated ? mockSession : null)
      }),
    [authenticated, initialPath],
  )
  // Links in the story change the route of this story only.
  const containerRef = useRef<HTMLDivElement>(null)
  useEffect(() => catchStoryLinks(frame, containerRef.current!), [frame])
  return (
    <reatomContext.Provider value={frame}>
      <div ref={containerRef}>{children}</div>
    </reatomContext.Provider>
  )
}

// Use in decorators:
// (Story, { parameters }) => (
//   <ReatomDecorator
//     authenticated={parameters['authenticated']}
//     initialPath={parameters['initialPath']}
//   >
//     <Story />
//   </ReatomDecorator>
// )
```

### Change for older copies

Copies from before January 2027 listened to the clicks of the whole document. So
one click changed all stories on a docs page. Now add `catchStoryLinks` to the
decorator, and remove `urlAtom.init.abort()`.

### Reference

Based on the pattern from [Reatom Extensibility Saves the Day](https://dev.to/guria/reatom-extensibility-saves-the-day-595e) and real usage in [modern-stack](https://github.com/Guria/modern-stack).
