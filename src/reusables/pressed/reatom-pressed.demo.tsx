import { wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import {
  activeTool,
  held,
  leaveTools,
  toolButton,
} from './reatom-pressed.example'

export default defineDemo({
  hint: 'Focus Pan. Hold P, then hold Zoom with the pointer. Release Zoom to return to Pan.',
  usage: `const held = reatomPressed<'Pan' | 'Zoom'>('held')
const activeTool = computed(() => held()[0] ?? 'Draw', 'activeTool')

held.press('KeyP', 'Pan')
held.press(7, 'Zoom')
held.press('KeyP', 'Pan') // false
held() // ['Zoom', 'Pan']

held.release(7)
activeTool() // 'Pan'`,
  setup: () => {
    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <div
            className="demo-row"
            role="group"
            aria-label="Temporary tools"
            onBlur={wrap(leaveTools)}
          >
            {(['Pan', 'Zoom'] as const).map((tool) => (
              <button
                key={tool}
                {...toolButton(tool)}
                data-primary={activeTool() === tool || undefined}
              >
                {tool} <kbd>{tool[0]}</kbd>
              </button>
            ))}
          </div>
          <dl className="demo-state">
            <dt>Active tool</dt>
            <dd>
              <output>{activeTool()}</output>
            </dd>
            <dt>Held, newest first</dt>
            <dd>
              <output>{held().join(', ') || 'None'}</output>
            </dd>
          </dl>
        </div>
      ),
      'PressedView',
    )

    return {
      View,
      trace: [held.press, held.release, held, activeTool],
      source: [{ text: '[...sources().values()].reverse()', target: held }],
    }
  },
})
