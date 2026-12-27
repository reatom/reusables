import type { RegistryItem } from 'jsrepo'

export const reatomRowsByKey = {
  name: 'reatomRowsByKey',
  type: 'reatom:factory',
  description:
    'Keeps row models by key when a list refreshes or changes order.',
  categories: ['state'],
  meta: {
    level: 'experimental',
    keywords: 'list, array, map, key, identity, reorder, refresh, draft, focus',
  },
  files: [
    { path: './reatom-rows-by-key.ts' },
    { path: './reatom-rows-by-key.md', role: 'doc' },
    { path: './reatom-rows-by-key.test.ts', role: 'test' },
    { path: './reatom-rows-by-key.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
