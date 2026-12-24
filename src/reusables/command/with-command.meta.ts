import type { RegistryItem } from 'jsrepo'

export const withCommand = {
  name: 'withCommand',
  type: 'reatom:extension',
  description:
    'Give an action a reactive label, shortcut and availability for menus and command palettes.',
  categories: ['tools'],
  meta: {
    level: 'experimental',
    keywords: 'keyboard hotkey command palette menu toolbar disabled',
  },
  files: [
    { path: './with-command.ts' },
    { path: './with-command.md', role: 'doc' },
    { path: './with-command.test.ts', role: 'test' },

    { path: './with-command.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
