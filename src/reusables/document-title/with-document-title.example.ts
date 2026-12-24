import { atom, computed, notify } from '@reatom/core'

import { withDocumentTitle } from './with-document-title'

// --- Derive a document title from a page label ---

const pageLabel = atom('Home', 'pageLabel')

const documentTitle = computed(
  () => `${pageLabel()} | My App`,
  'documentTitle',
).extend(withDocumentTitle())

// The sync is active only while the atom has subscribers.
// Before subscribing, document.title is untouched.
// The title is written at the end of the tick. `notify` does it now.
const unsub = documentTitle.subscribe(() => {})
notify()
console.log(document.title) // 'Home | My App'

pageLabel.set('Settings')
notify()
console.log(document.title) // 'Settings | My App'

// After unsubscribing, further changes no longer touch document.title.
unsub()
pageLabel.set('Profile')
notify()
console.log(document.title) // still 'Settings | My App'
