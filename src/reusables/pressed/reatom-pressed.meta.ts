import type { RegistryItem } from 'jsrepo'

export const reatomPressed = {
  name: 'reatomPressed',
  type: 'reatom:factory',
  description: 'Tracks the values held by keys and pointers, newest first.',
  categories: ['state'],
  meta: {
    level: 'experimental',
    keywords:
      'keyboard, pointer, touch, keydown, keyup, key repeat, simultaneous presses, hold, release',
  },
  files: [
    { path: './reatom-pressed.ts' },
    { path: './reatom-pressed.md', role: 'doc' },
    { path: './reatom-pressed.test.ts', role: 'test' },
    { path: './reatom-pressed.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
