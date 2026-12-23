import type { RegistryItem } from 'jsrepo'

export const test = {
  name: 'test',
  type: 'reatom:utility',
  description: 'Runs each Vitest test in its own Reatom context.',
  categories: ['testing'],
  meta: {
    level: 'stable',
    keywords: 'vitest, unit test, context, mock, missing async stack',
    needs: 'vitest',
  },
  add: 'optionally-on-init',
  devDependencies: [{ name: 'vitest', version: '^4.0.18', ecosystem: 'js' }],
  files: [{ path: './test.ts' }, { path: './test.md', role: 'doc' }],
} satisfies RegistryItem
