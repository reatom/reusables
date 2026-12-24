import { action, atom, onEvent, reatomLens, wrap } from '@reatom/core'

import { withUndo } from './with-undo'

// --- A text: letters typed without a pause are one step ---

const text = atom('', 'text').extend(withUndo({ groupMs: 500 }))

text.set('H')
text.set('Hello')
console.log(text.undo()) // ''
console.log(text.redo()) // 'Hello'

// --- Load a document: the user cannot undo the load ---

const loadText = action(async (id: string) => {
  const response = await wrap(fetch(`/api/texts/${id}`))
  text.set(await wrap(response.text()))
  text.clearHistory()
}, 'loadText')

loadText('1')

// --- Several values with the same steps ---

const shape = atom({ x: 0, color: 'red' }, 'shape').extend(withUndo())
const x = reatomLens(shape, 'x')
const color = reatomLens(shape, 'color')

const paint = action(() => {
  x.set(10)
  color.set('blue')
}, 'paint')

paint()
shape.undo()
console.log(x(), color()) // 0 'red'

// --- Keys ---

onEvent(window, 'keydown', (event) => {
  if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'z') {
    return
  }
  event.preventDefault()
  if (event.shiftKey) shape.redo()
  else shape.undo()
})
