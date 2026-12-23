import { atom, computed, effect, withConnectHook, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import { withDocumentTitle } from './with-document-title'

export default defineDemo({
  hint: 'Switch the connection on and press +. Look at the name of the browser tab.',
  usage: `const title = computed(() => \`(\${unread()}) Inbox\`, 'title').extend(
  withDocumentTitle(),
)

title.subscribe() // document.title is '(2) Inbox'`,
  setup: () => {
    const unread = atom(2, 'unread')

    const title = computed(() => `(${unread()}) Inbox`, 'title').extend(
      withDocumentTitle(),
      // The item leaves the last title. This page puts its own title back.
      // The last connect hook runs first, so it sees the title of the page.
      withConnectHook(() => {
        const pageTitle = document.title
        return () => {
          document.title = pageTitle
        }
      }),
    )

    const isConnected = atom(false, 'isConnected')

    const documentTitle = atom('', 'document.title').extend(
      withConnectHook((target) => {
        const read = wrap(() => void target.set(document.title))
        const observer = new MutationObserver(read)
        observer.observe(document.head, {
          characterData: true,
          childList: true,
          subtree: true,
        })
        read()
        effect(() => {
          if (isConnected()) title()
        }, 'connection')
        return () => observer.disconnect()
      }),
    )

    const Connection = reatomComponent(
      () => (
        <input
          type="checkbox"
          role="switch"
          aria-label="Connected"
          checked={isConnected()}
          onChange={wrap((event) =>
            isConnected.set(event.currentTarget.checked),
          )}
        />
      ),
      'DocumentTitleConnection',
    )

    const Add = reatomComponent(
      () => (
        <button
          type="button"
          data-primary
          aria-label="Add an unread message"
          onClick={wrap(() => unread.set((count) => count + 1))}
        >
          +
        </button>
      ),
      'DocumentTitleAdd',
    )

    // `title` is not read in the views: a read there connects it.
    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <div className="demo-row">
            <code>unread</code>
            <output className="demo-value">{unread()}</output>
            <Add />
          </div>
          <label className="demo-row">
            <code>title</code>
            <Connection />
            connected
          </label>
          <dl className="demo-state">
            <dt>
              <code>document.title</code>
            </dt>
            <dd>
              <output>{documentTitle()}</output>
            </dd>
          </dl>
        </div>
      ),
      'DocumentTitleView',
    )

    const Row = reatomComponent(
      () => (
        <div className="demo-row">
          <Connection />
          <Add />
          <output>{documentTitle()}</output>
        </div>
      ),
      'DocumentTitleRow',
    )

    return {
      View,
      Row,
      trace: [unread, title, documentTitle],
      source: [{ text: 'document.title = title', target: documentTitle }],
    }
  },
})
