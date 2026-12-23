import { wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import {
  reatomThemePreference,
  type ThemePreference,
} from './reatom-theme-preference'

const preferences: ThemePreference[] = ['system', 'light', 'dark']

export default defineDemo({
  hint: 'Pick a theme for the box. Reload the page: the choice stays.',
  usage: `const theme = reatomThemePreference()

theme.set('system')
theme.resolved() // 'light' or 'dark', from the device`,
  setup: () => {
    const theme = reatomThemePreference({
      key: 'demo.reatomThemePreference',
      name: 'theme',
    })

    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <div className="demo-row" role="group" aria-label="Theme preference">
            {preferences.map((preference) => (
              <button
                key={preference}
                type="button"
                aria-pressed={theme() === preference}
                data-primary={theme() === preference || undefined}
                onClick={wrap(() => theme.set(preference))}
              >
                {preference}
              </button>
            ))}
          </div>
          <div
            style={{
              background: 'Canvas',
              border: '1px solid',
              borderRadius: 6,
              color: 'CanvasText',
              colorScheme: theme.resolved(),
              padding: 16,
            }}
          >
            Preview
          </div>
          <dl className="demo-state">
            <dt>
              <code>theme()</code>
            </dt>
            <dd>
              <output>{theme()}</output>
            </dd>
            <dt>
              <code>theme.resolved()</code>
            </dt>
            <dd>
              <output>{theme.resolved()}</output>
            </dd>
          </dl>
        </div>
      ),
      'ThemePreferenceView',
    )

    const Row = reatomComponent(
      () => (
        <div className="demo-row">
          <select
            aria-label="Theme preference"
            value={theme()}
            onChange={wrap((event) =>
              theme.set(event.currentTarget.value as ThemePreference),
            )}
          >
            {preferences.map((preference) => (
              <option key={preference}>{preference}</option>
            ))}
          </select>
          <output>{theme.resolved()}</output>
        </div>
      ),
      'ThemePreferenceRow',
    )

    return {
      View,
      Row,
      trace: [theme, theme.resolved],
      source: [
        {
          text: "return isDarkPreferred() ? 'dark' : 'light'",
          target: theme.resolved,
        },
      ],
    }
  },
})
