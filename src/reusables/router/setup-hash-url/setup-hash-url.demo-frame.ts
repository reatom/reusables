import { urlAtom } from '@reatom/core'

import { setupHashUrl } from './setup-hash-url'

// The history of the frame is fake: the Back button of the browser must leave
// the page, not go back in the demo.
const entries = [location.hash]
history.pushState = (_data, _unused, url) => {
  entries.push(String(url))
  history.replaceState({}, '', url)
}
const showEntry = () =>
  location.replace(new URL(entries.at(-1)!, location.href).href)

setupHashUrl()

const app = {
  go: (path: string) => urlAtom.go(path),
  back: () => {
    if (entries.length > 1) entries.pop()
    showEntry()
  },
  type: (hash: string) => {
    entries[entries.length - 1] = hash
    showEntry()
  },
  subscribe: (onChange: (pathname: string, hash: string) => void) =>
    urlAtom.subscribe((url) => onChange(url.pathname, location.hash)),
}

export type HashApp = typeof app

Object.assign(window, { app })
