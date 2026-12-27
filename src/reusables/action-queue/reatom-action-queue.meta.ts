import type { RegistryItem } from 'jsrepo'

export const reatomActionQueue = {
  name: 'reatomActionQueue',
  type: 'reatom:factory',
  description:
    'Runs functions one at a time, each with its own status, error and abort.',
  categories: ['async'],
  meta: {
    level: 'experimental',
    keywords:
      'queue, job, task runner, sequential, one at a time, serial, concurrency, upload list, steps, cancel',
  },
  files: [
    { path: './reatom-action-queue.ts' },
    { path: './reatom-action-queue.md', role: 'doc' },
    { path: './reatom-action-queue.test.ts', role: 'test' },
    { path: './reatom-action-queue.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
