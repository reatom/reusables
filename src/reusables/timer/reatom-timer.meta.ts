import type { RegistryItem } from 'jsrepo'

export const reatomTimer = {
  name: 'reatomTimer',
  type: 'reatom:factory',
  files: [
    { path: './reatom-timer.ts' },
    { path: './reatom-timer.md', role: 'doc' },
    { path: './reatom-timer.test.ts', role: 'test' },
    { path: './reatom-timer.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
