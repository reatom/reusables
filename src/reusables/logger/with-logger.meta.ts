import type { RegistryItem } from 'jsrepo'

export const withLogger = {
  name: 'withLogger',
  type: 'reatom:extension',
  description:
    'Calls your function on each update of an atom and each call of an action.',
  categories: ['tools'],
  meta: {
    level: 'stable',
    keywords: 'log, debug, trace, analytics',
  },
  files: [
    { path: './with-logger.ts' },
    { path: './with-logger.md', role: 'doc' },
    { path: './with-logger.test.ts', role: 'test' },
    { path: './with-logger.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
