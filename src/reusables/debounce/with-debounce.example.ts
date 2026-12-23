import {
  action,
  atom,
  computed,
  onEvent,
  withAsync,
  withChangeHook,
  wrap,
} from '@reatom/core'

import { withDebounce } from './with-debounce'

// --- Save a note while the user types ---

const saveNote = action(async (text: string) => {
  const response = await wrap(
    fetch('/api/note', { method: 'PUT', body: text, keepalive: true }),
  )
  if (!response.ok) throw new Error(`Not saved: ${response.status}`)
}, 'saveNote').extend(withAsync(), withDebounce(500))

const note = atom('', 'note').extend(
  withChangeHook((text) => saveNote.schedule(text)),
)

const noteStatus = computed(() => {
  if (saveNote.isScheduled() || saveNote.pending() > 0) return 'Saving'
  return saveNote.error() ? 'Not saved' : 'Saved'
}, 'noteStatus')

noteStatus.subscribe((status) => console.log(status))
note.set('Buy milk')

// --- Save at once when the tab is hidden or closed ---

onEvent(document, 'visibilitychange', () => {
  if (document.visibilityState === 'hidden') void saveNote.flush()
})

// --- Wait for the last save before the next step ---

const publish = action(async () => {
  await wrap(saveNote.flush()) // throws when the last save failed
  await wrap(fetch('/api/note/publish', { method: 'POST' }))
}, 'publish')

publish().catch((error) => console.log(error))
