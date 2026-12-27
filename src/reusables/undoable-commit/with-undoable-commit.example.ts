import {
  action,
  atom,
  computed,
  onEvent,
  withAsync,
  withCallHook,
  wrap,
} from '@reatom/core'

import { withUndoableCommit } from './with-undoable-commit'

interface Mail {
  id: string
  subject: string
}

const mails = atom<Mail[]>(
  [
    { id: '1', subject: 'Invoice' },
    { id: '2', subject: 'Team lunch' },
  ],
  'mails',
)

// --- Archive with an undo message ---

const archive = action(async (id: string) => {
  const response = await wrap(
    fetch(`/api/mails/${id}/archive`, { method: 'POST' }),
  )
  if (!response.ok) throw new Error(`Not archived: ${response.status}`)
  // Before the action ends: then its step goes away without a flash.
  mails.set((list) => list.filter((mail) => mail.id !== id))
}, 'archive').extend(withAsync(), withUndoableCommit({ delayMs: 6000 }))

/** What the screen shows: the data without the mails that are staged. */
const inbox = computed(() => {
  const hidden = new Set(archive.staged().map(({ params: [id] }) => id))
  return mails().filter((mail) => !hidden.has(mail.id))
}, 'inbox')

/** One undo message for each step that can go back. */
const messages = computed(
  () =>
    archive.waiting().map(({ id, params: [mailId] }) => ({
      text: `Archived: ${mails().find((mail) => mail.id === mailId)?.subject}`,
      undo: wrap(() => archive.undo(id)),
      close: wrap(() => archive.commit(id)),
    })),
  'messages',
)

inbox.subscribe((list) => console.log(list))
messages.subscribe((list) => console.log(list))
archive.stage('1')

// --- Undo from the keyboard ---

onEvent(window, 'keydown', (event) => {
  if (event.key === 'z' && (event.ctrlKey || event.metaKey)) archive.undo()
})

// --- Tell which mail came back, and why ---

archive.onReject.extend(
  withCallHook(({ error, params: [id] }) => {
    console.log(`Mail ${id} is back in the inbox`, error)
  }),
)
