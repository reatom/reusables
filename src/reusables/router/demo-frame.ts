import { abortVar, wrap } from '@reatom/core'

/**
 * Runs a script in a hidden frame of the same origin. The script gets its own
 * `window`, address and `urlAtom`, so it cannot change the page around the
 * demo. The frame is removed when the caller is aborted.
 */
export const openDemoFrame = async <App>(script: string, address: string) => {
  const frame = document.createElement('iframe')
  frame.hidden = true
  frame.title = 'Demo application'
  document.body.append(frame)
  abortVar.subscribe(() => frame.remove())

  // After `open` the frame has the address of the page, not `about:blank`.
  const content = frame.contentDocument!
  content.open()
  content.write('<!doctype html><title>Demo application</title>')
  content.close()
  frame.contentWindow!.history.replaceState(null, '', address)

  await wrap(
    new Promise((resolve, reject) => {
      const element = frame.contentDocument!.createElement('script')
      element.type = 'module'
      element.src = script
      element.onload = resolve
      element.onerror = () => reject(new Error('The demo did not load.'))
      frame.contentDocument!.head.append(element)
    }),
  )

  return (frame.contentWindow as Window & { app?: App }).app!
}
