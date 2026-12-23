import { effect, wrap } from '@reatom/core'

import { reatomClipboard } from './reatom-clipboard'

// --- One button ---

const clipboard = reatomClipboard({ name: 'clipboard' })
const button = document.querySelector('button')!

button.onclick = wrap(() => clipboard.copy('https://example.com'))

effect(() => {
  const labels = { idle: 'Copy', copied: 'Copied', failed: 'Not copied' }
  button.textContent = labels[clipboard()]
  button.title = clipboard.copy.error()?.message ?? ''
})

// --- A list: each row has its own status ---

const reatomKey = (value: string) => ({
  value,
  clipboard: reatomClipboard({ showMs: 1000, name: `key#${value}.clipboard` }),
})

const keys = ['red', 'green'].map(reatomKey)

void keys[0]!.clipboard.copy(keys[0]!.value)
