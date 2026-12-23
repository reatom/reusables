import { action, atom, computed } from '@reatom/core'

import { defineDemo } from '../../site/demo'
import { withReact } from './with-react'

export default defineDemo({
  hint: 'Press + and −. These are plain React components that use the hook.',
  usage: `const quantity = atom(1, 'quantity').extend(withReact())

function Quantity() {
  const [value, setValue] = quantity.useReact()
  return <button onClick={() => setValue(value + 1)}>{value}</button>
}`,
  setup: () => {
    const quantity = atom(1, 'quantity').extend(withReact())
    const total = computed(() => quantity() * 12, 'total').extend(withReact())
    const clear = action(() => quantity.set(0), 'clear').extend(withReact())

    function Quantity() {
      const [value, setValue] = quantity.useReact()
      return (
        <>
          <button
            type="button"
            aria-label="Remove one"
            disabled={value === 0}
            onClick={() => setValue(value - 1)}
          >
            −
          </button>
          <output className="demo-value">{value}</output>
          <button
            type="button"
            data-primary
            aria-label="Add one"
            onClick={() => setValue(value + 1)}
          >
            +
          </button>
        </>
      )
    }

    function Total() {
      const [value] = total.useReact()
      return <output>€{value}</output>
    }

    function Clear() {
      const onClear = clear.useReact()
      return (
        <button type="button" onClick={() => onClear()}>
          Clear
        </button>
      )
    }

    function View() {
      return (
        <div className="demo-stack">
          <div className="demo-row">
            <code>quantity.useReact()</code>
            <Quantity />
          </div>
          <div className="demo-row">
            <code>total.useReact()</code>
            <Total />
          </div>
          <div className="demo-row">
            <code>clear.useReact()</code>
            <Clear />
          </div>
        </div>
      )
    }

    function Row() {
      return (
        <div className="demo-row">
          <Quantity />
          <Total />
        </div>
      )
    }

    return {
      View,
      Row,
      trace: [quantity, total, clear],
      source: [
        { text: '() => useAtom(target).slice(0, 2)', target: quantity },
        { text: '() => useAction(target)', target: clear },
      ],
    }
  },
})
