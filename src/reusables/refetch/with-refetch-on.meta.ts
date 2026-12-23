import type { RegistryItem } from 'jsrepo'

export const withRefetchOn = {
  name: 'withRefetchOn',
  type: 'reatom:extension',
  files: [
    { path: './with-refetch-on.ts' },
    { path: './with-refetch-on.md', role: 'doc' },
    { path: './with-refetch-on.test.ts', role: 'test' },
    { path: './with-refetch-on.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
