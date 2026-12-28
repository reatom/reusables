import { computed, onEvent, withConnectHook, wrap } from '@reatom/core'
import type { ButtonHTMLAttributes, FocusEvent } from 'react'

import { reatomPressed } from './reatom-pressed'

type Tool = 'Pan' | 'Zoom'

export const held = reatomPressed<Tool>('held').extend(
  withConnectHook(() => onEvent(window, 'blur', () => held.release())),
)

// When the last temporary tool is released, resume drawing.
export const activeTool = computed(() => held()[0] ?? 'Draw', 'activeTool')

// Use onBlur={wrap(leaveTools)} on the group that contains both buttons.
export function leaveTools(event: FocusEvent<HTMLElement>) {
  if (!event.currentTarget.contains(event.relatedTarget)) held.release()
}

// Spread these props on each tool button inside a reatomComponent.
export const toolButton = (
  tool: Tool,
): ButtonHTMLAttributes<HTMLButtonElement> => ({
  type: 'button',
  'aria-pressed': held().includes(tool),
  style: { touchAction: 'none' },
  onKeyDown: wrap((event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const key = event.key.toLowerCase()
    if (key === 'p') held.press(event.code, 'Pan')
    if (key === 'z') held.press(event.code, 'Zoom')
    if (key === ' ' || key === 'enter') held.press(event.code, tool)
  }),
  onKeyUp: wrap((event) => held.release(event.code)),
  onPointerDown: wrap((event) => {
    if (event.button !== 0) return
    event.currentTarget.focus()
    event.currentTarget.setPointerCapture(event.pointerId)
    held.press(event.pointerId, tool)
  }),
  onPointerUp: wrap((event) => held.release(event.pointerId)),
  onPointerCancel: wrap((event) => held.release(event.pointerId)),
})
