import { action, atom, computed, onEvent, withAsync, wrap } from '@reatom/core'

import { withDebounce } from './with-debounce'

// --- Save a note while the user types ---

const saveNote = action(async (text: string) => {
  const response = await wrap(
    fetch('/api/note', { method: 'PUT', body: text, keepalive: true }),
  )
  if (!response.ok) throw new Error(`Not saved: ${response.status}`)
}, 'saveNote').extend(withAsync(), withDebounce(500))

const note = atom('', 'note')

// `schedule` is in the edit itself. A change hook runs later in the tick, so a
// `flush` right after the edit would not know about it.
const editNote = action((text: string) => {
  note.set(text)
  saveNote.schedule(text)
}, 'editNote')

const noteStatus = computed(() => {
  if (saveNote.isScheduled() || saveNote.pending() > 0) return 'Saving'
  return saveNote.error() ? 'Not saved' : 'Saved'
}, 'noteStatus')

noteStatus.subscribe((status) => console.log(status))
editNote('Buy milk')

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
