import type { RegistryItem } from 'jsrepo'

export const withUndoableCommit = {
  name: 'withUndoableCommit',
  type: 'reatom:extension',
  description:
    'Shows a change at once and sends the request only after the time for an undo.',
  categories: ['async'],
  meta: {
    level: 'experimental',
    keywords:
      'undo toast, undo send, snackbar, optimistic update, delayed request, archive, delete',
  },
  files: [
    { path: './with-undoable-commit.ts' },
    { path: './with-undoable-commit.md', role: 'doc' },
    { path: './with-undoable-commit.test.ts', role: 'test' },
    { path: './with-undoable-commit.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
