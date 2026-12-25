import { action, atom, computed, withAsync, wrap } from '@reatom/core'

import { withDoubleCheck } from './with-double-check'

// --- Delete one item of a list ---

const projects = atom(['Garden', 'Kitchen'], 'projects')

const removeProject = action(async (name: string) => {
  const url = `/api/projects/${encodeURIComponent(name)}`
  const response = await wrap(fetch(url, { method: 'DELETE' }))
  if (!response.ok) throw new Error(`Not deleted: ${response.status}`)
  projects.set((list) => list.filter((project) => project !== name))
}, 'removeProject').extend(withAsync(), withDoubleCheck({ timeoutMs: 4000 }))

// The question belongs to one item, so only its button changes.
const buttons = computed(
  () =>
    projects().map((name) => ({
      name,
      label:
        removeProject.asking()?.[0] === name ? `Delete ${name}?` : 'Delete',
    })),
  'buttons',
)

buttons.subscribe((list) => console.log(list))
removeProject.press('Garden') // asks for 4 seconds

// --- Handlers for the button ---

export const reatomDeleteHandlers = (name: string) => ({
  onclick: wrap((event: MouseEvent) => {
    // The second click of a fast double click is not an answer.
    if (event.detail < 2) void removeProject.press(name)
  }),
  onblur: wrap(() => removeProject.cancel()),
  onkeydown: wrap((event: KeyboardEvent) => {
    if (event.key === 'Escape') removeProject.cancel()
  }),
})
