import type { RegistryItem } from 'jsrepo'

export const withDebounce = {
  name: 'withDebounce',
  type: 'reatom:extension',
  description:
    'Delays an async action until the calls stop, for example a save.',
  categories: ['async'],
  meta: {
    level: 'experimental',
    keywords: 'debounce, delay, autosave, flush, cancel, save while typing',
  },
  files: [
    { path: './with-debounce.ts' },
    { path: './with-debounce.md', role: 'doc' },
    { path: './with-debounce.test.ts', role: 'test' },
    { path: './with-debounce.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
