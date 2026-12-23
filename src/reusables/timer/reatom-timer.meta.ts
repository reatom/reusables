import type { RegistryItem } from 'jsrepo'

export const reatomTimer = {
  name: 'reatomTimer',
  type: 'reatom:factory',
  description:
    'Counts down with pause, progress and exact time after a suspended tab.',
  categories: ['state'],
  meta: {
    level: 'experimental',
    keywords: 'countdown, stopwatch, pause, interval, rest, delay',
    nextCore: 'reatomTimer',
  },
  files: [
    { path: './reatom-timer.ts' },
    { path: './reatom-timer.md', role: 'doc' },
    { path: './reatom-timer.test.ts', role: 'test' },
    { path: './reatom-timer.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
