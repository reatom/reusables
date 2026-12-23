import { context, urlAtom } from '@reatom/core'

import { setupStorybookUrl } from './setup-storybook-url'

// The history of the frame is fake: the Back button of the browser must leave
// the page, not go back in the demo.
history.pushState = (_data, _unused, url) => history.replaceState({}, '', url)

const app = {
  start: (
    path: string,
    isSetup: boolean,
    onChange: (pathname: string) => void,
  ) => {
    const story = isSetup ? setupStorybookUrl() : context.start()
    story.run(() => {
      urlAtom.go(path)
      urlAtom.subscribe((url) => onChange(url.pathname))
    })
    return (nextPath: string) => story.run(() => urlAtom.go(nextPath))
  },
  // Without the setup, `urlAtom` writes the address in a timer.
  watchAddress: (onChange: (address: string) => void) => {
    const { replaceState } = history
    history.replaceState = (...params) => {
      replaceState.apply(history, params)
      onChange(location.pathname + location.search)
    }
  },
}

export type StorybookApp = typeof app

Object.assign(window, { app })
