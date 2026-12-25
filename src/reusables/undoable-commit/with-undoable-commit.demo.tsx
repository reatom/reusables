import { action, atom, computed, sleep, withAsync, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import { withUndoableCommit } from './with-undoable-commit'

const initMails = ['Invoice for March', 'Team lunch', 'Ticket to Oslo']

export default defineDemo({
  hint: 'Archive a mail and undo it: the server gets no request. Then archive one and wait.',
  usage: `const archive = action(async (mail: string) => {
  await wrap(sendToServer(mail))
  mails.set((list) => list.filter((item) => item !== mail))
}, 'archive').extend(withAsync(), withUndoableCommit({ delayMs: 4000 }))

const inbox = computed(() => {
  const hidden = archive.staged().map(({ params: [mail] }) => mail)
  return mails().filter((mail) => !hidden.includes(mail))
}, 'inbox')

<button onClick={wrap(() => archive.stage(mail))}>Archive</button>
<button onClick={wrap(() => archive.undo(step.id))}>Undo</button>`,
  setup: () => {
    const mails = atom(initMails, 'mails')
    const isOffline = atom(false, 'isOffline')
    const requests = atom<string[]>([], 'requests')

    const archive = action(async (mail: string) => {
      const fails = isOffline()
      requests.set((list) =>
        [`${mail}${fails ? ' (failed)' : ''}`, ...list].slice(0, 3),
      )
      await wrap(sleep(600))
      if (fails) throw new Error('The server did not answer')
      mails.set((list) => list.filter((item) => item !== mail))
    }, 'archive').extend(
      withAsync(),
      // Nothing is lost here, so the page can close without a question.
      withUndoableCommit({ delayMs: 4000, warnOnClose: false }),
    )

    const inbox = computed(() => {
      const hidden = archive.staged().map(({ params: [mail] }) => mail)
      return mails().filter((mail) => !hidden.includes(mail))
    }, 'inbox')

    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <ul className="demo-list" aria-label="Inbox">
            {inbox().map((mail) => (
              <li key={mail}>
                <span style={{ marginRight: 'auto' }}>{mail}</span>
                <button
                  type="button"
                  aria-label={`Archive ${mail}`}
                  onClick={wrap(() => archive.stage(mail))}
                >
                  Archive
                </button>
              </li>
            ))}
          </ul>
          <div role="status">
            {archive.waiting().map(({ id, params: [mail] }) => (
              <div key={id} className="demo-row">
                <span style={{ marginRight: 'auto' }}>Archived: {mail}</span>
                <button
                  type="button"
                  data-primary
                  aria-label={`Undo ${mail}`}
                  onClick={wrap(() => archive.undo(id))}
                >
                  Undo
                </button>
              </div>
            ))}
          </div>
          <div className="demo-row">
            <label>
              <input
                type="checkbox"
                checked={isOffline()}
                onChange={wrap((event) =>
                  isOffline.set(event.currentTarget.checked),
                )}
              />{' '}
              Server fails
            </label>
            <button
              type="button"
              disabled={
                mails().length === initMails.length ||
                archive.staged().length > 0
              }
              onClick={wrap(() => mails.set(initMails))}
            >
              Restore mails
            </button>
          </div>
          <p className="demo-note">The last requests to the server:</p>
          <ol className="demo-list" aria-label="Requests">
            {requests().map((request, index) => (
              <li key={index}>{request}</li>
            ))}
          </ol>
        </div>
      ),
      'UndoableCommitView',
    )

    return {
      View,
      trace: [archive.stage, archive.undo, inbox, archive],
      source: [
        { text: 'computed(() => steps()', target: archive.staged },
        {
          text: 'steps().filter((step) => !step.isSent)',
          target: archive.waiting,
        },
      ],
      time: { with: [archive.stage, inbox, archive] },
    }
  },
})
