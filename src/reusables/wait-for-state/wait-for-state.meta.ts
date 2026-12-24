import type { RegistryItem } from 'jsrepo'

export const waitForState = {
  name: 'waitForState',
  type: 'reatom:utility',
  description:
    'Retry a test assertion in the same Reatom context until it passes or times out.',
  categories: ['testing'],
  meta: {
    level: 'experimental',
    keywords: 'wait for poll retry asynchronous assertion timeout',
  },
  files: [
    { path: './wait-for-state.ts' },
    { path: './wait-for-state.md', role: 'doc' },
    { path: './wait-for-state.test.ts', role: 'test' },

    { path: './wait-for-state.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
