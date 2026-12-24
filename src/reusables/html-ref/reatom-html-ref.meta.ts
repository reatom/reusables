import type { RegistryItem } from 'jsrepo'

export const reatomHtmlRef = {
  name: 'reatomHtmlRef',
  type: 'reatom:factory',
  description:
    'Store a mounted HTML element in an atom with a stable React ref callback.',
  categories: ['react'],
  meta: {
    level: 'experimental',
    keywords: 'dom node focus mount unmount callback ref',
  },
  files: [
    { path: './reatom-html-ref.ts' },
    { path: './reatom-html-ref.md', role: 'doc' },
    { path: './reatom-html-ref.test.ts', role: 'test' },
    { path: './reatom-html-ref.browser.test.ts', role: 'test' },
    { path: './reatom-html-ref.example.tsx', role: 'example' },
  ],
} satisfies RegistryItem
