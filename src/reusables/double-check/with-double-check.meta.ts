import type { RegistryItem } from 'jsrepo'

export const withDoubleCheck = {
  name: 'withDoubleCheck',
  type: 'reatom:extension',
  description:
    'Asks before an action runs: the second press calls it, and the question times out.',
  categories: ['state'],
  meta: {
    level: 'experimental',
    keywords:
      'confirm, are you sure, confirmation, delete button, dangerous action, two clicks, timeout',
  },
  files: [
    { path: './with-double-check.ts' },
    { path: './with-double-check.md', role: 'doc' },
    { path: './with-double-check.test.ts', role: 'test' },
    { path: './with-double-check.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
