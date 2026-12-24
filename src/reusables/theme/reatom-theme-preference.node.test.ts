import { expect, test } from 'test'

import { reatomThemePreference } from './reatom-theme-preference'

test('resolves the system theme to light on a server', () => {
  const theme = reatomThemePreference()

  expect(theme.resolved()).toBe('light')
  theme.set('dark')
  expect(theme.resolved()).toBe('dark')
})
