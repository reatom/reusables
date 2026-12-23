import type { RegistryItem } from 'jsrepo'

export const reatomThemePreference = {
  name: 'reatomThemePreference',
  type: 'reatom:factory',
  description: 'Stores light, dark or system theme and resolves it.',
  categories: ['browser'],
  meta: {
    level: 'experimental',
    keywords: 'dark mode, color scheme, theme switch, prefers-color-scheme',
    nextCore: 'themeAtom',
  },
  files: [
    { path: './reatom-theme-preference.ts' },
    { path: './reatom-theme-preference.md', role: 'doc' },
    {
      path: './reatom-theme-preference.browser.test.ts',
      role: 'test',
    },
    { path: './reatom-theme-preference.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
