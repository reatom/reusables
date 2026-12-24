import type { RegistryItem } from 'jsrepo'

export const reatomLoadingIndicator = {
  name: 'reatomLoadingIndicator',
  type: 'reatom:factory',
  description:
    'Hide the spinner for quick requests and keep it visible long enough for slower ones.',
  categories: ['async'],
  meta: {
    level: 'experimental',
    keywords: 'pending loading spinner delay flicker minimum duration',
  },
  files: [
    { path: './reatom-loading-indicator.ts' },
    { path: './reatom-loading-indicator.md', role: 'doc' },
    { path: './reatom-loading-indicator.test.ts', role: 'test' },

    { path: './reatom-loading-indicator.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
