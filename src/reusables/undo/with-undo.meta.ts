import type { RegistryItem } from 'jsrepo'

export const withUndo = {
  name: 'withUndo',
  type: 'reatom:extension',
  description: 'Adds undo and redo to an atom.',
  categories: ['state'],
  meta: {
    level: 'experimental',
    keywords: 'undo, redo, history, time travel, revert, ctrl z, editor',
  },
  files: [
    { path: './with-undo.ts' },
    { path: './with-undo.md', role: 'doc' },
    { path: './with-undo.test.ts', role: 'test' },
    { path: './with-undo.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
