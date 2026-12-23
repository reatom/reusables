import type { RegistryItem } from 'jsrepo'

export const withRefetchOn = {
  name: 'withRefetchOn',
  type: 'reatom:extension',
  description:
    'Loads data again on a signal: tab focus, socket message, interval.',
  categories: ['async'],
  meta: {
    level: 'experimental',
    keywords:
      'refetch, revalidate, window focus, reconnect, polling, stale data, websocket',
  },
  files: [
    { path: './with-refetch-on.ts' },
    { path: './with-refetch-on.md', role: 'doc' },
    { path: './with-refetch-on.test.ts', role: 'test' },
    { path: './with-refetch-on.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
