# setupStorybookUrl

Configures `urlAtom` for Storybook: disables History API sync and restores the original iframe URL after every state change. Routing state still works internally — components respond to URL changes, links generate correct paths — but the iframe URL stays fixed so Storybook remains happy.

Returns a context frame suitable for passing to `reatomContext.Provider`, isolating each story's routing state.

## `setupStorybookUrl(initialPath?, beforeNavigate?)`

Call in a Storybook decorator to set up routing per story.

### Parameters

| Parameter        | Type         | Default | Description                                                                                                                                      |
| ---------------- | ------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `initialPath`    | `string`     | `''`    | Optional path to navigate to after setup                                                                                                         |
| `beforeNavigate` | `() => void` | —       | Optional setup (e.g. auth state) executed inside the frame before navigation, so route matching and loaders run only once with the correct state |

### Returns

A context frame (`Frame`) to provide to React context.

### Example

```tsx
// .storybook/preview.tsx
import { reatomContext } from '@reatom/react'
import { useEffect, useMemo, type PropsWithChildren } from 'react'
import { setupStorybookUrl } from '#reatom/utility/setup-storybook-url'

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
  // A removed story must not listen to clicks and to the browser history.
  useEffect(() => () => frame.run(() => urlAtom.init.abort()), [frame])
  return (
    <reatomContext.Provider value={frame}>{children}</reatomContext.Provider>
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

### How it works

1. Captures the current `window.location.href` (module-level)
2. Creates an isolated context frame via `context.start()`
3. Inside the frame:
   - Replaces `urlAtom.sync` with `noop` to prevent History API calls
   - Adds a change hook that restores the original URL via `history.replaceState` after every `urlAtom` update
   - Runs `beforeNavigate` (if provided) — state set here is visible to route loaders on first evaluation, avoiding concurrent loader abort errors
   - Navigates to `BASE_URL + initialPath` via `urlAtom.go()`
4. Returns the frame for use with `reatomContext.Provider`

### Reference

Based on the pattern from [Reatom Extensibility Saves the Day](https://dev.to/guria/reatom-extensibility-saves-the-day-595e) and real usage in [modern-stack](https://github.com/Guria/modern-stack).
