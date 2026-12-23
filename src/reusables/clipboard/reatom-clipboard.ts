import {
  abortVar,
  action,
  atom,
  isAbort,
  named,
  sleep,
  withAbort,
  withAsync,
  wrap,
  type Action,
  type AsyncExt,
  type AtomLike,
} from '@reatom/core'

export type ClipboardStatus = 'idle' | 'copied' | 'failed'

/** Options for {@link reatomClipboard}. */
export interface ClipboardOptions {
  /** How long the result stays before the status is `'idle'` again, in ms. */
  showMs?: number
  name?: string
}

export interface ClipboardAtom extends AtomLike<ClipboardStatus> {
  /** Writes the text to the clipboard. `copy.error()` has the reason of a fail. */
  copy: Action<[text: string], Promise<void>> & AsyncExt<[text: string], void>
}

/**
 * Factory for a copy button: copies text and shows the result for a short time.
 *
 * @example
 *   const clipboard = reatomClipboard({ name: 'clipboard' })
 *   button.onclick = wrap(() => clipboard.copy('Hello'))
 *   clipboard() // 'copied', and 'idle' after two seconds
 */
export const reatomClipboard = ({
  showMs = 2000,
  name = named('clipboard'),
}: ClipboardOptions = {}): ClipboardAtom => {
  const status = atom<ClipboardStatus>('idle', name)

  // Called with `spawn`: a new write must not stop the time of the old result.
  const show = action(async (result: ClipboardStatus) => {
    status.set(result)
    await wrap(sleep(showMs))
    status.set('idle')
  }, `${name}._show`).extend(withAbort())

  const write = action(async (text: string) => {
    try {
      // Nothing may wait before this line: the browser allows the write only
      // in the click itself.
      await wrap(navigator.clipboard.writeText(text))
      void abortVar.spawn(show, 'copied')
    } catch (error) {
      if (!isAbort(error)) void abortVar.spawn(show, 'failed')
      throw error
    }
  }, `${name}._write`).extend(withAbort())

  return status.extend(() => ({
    // `spawn`: a menu that closes on the click must not stop the write or leave
    // the status at 'copied' forever.
    copy: action(
      (text: string) => abortVar.spawn(write, text),
      `${name}.copy`,
    ).extend(withAsync()),
  }))
}
