import type { RegistryItem } from 'jsrepo'

export const reatomClipboard = {
  name: 'reatomClipboard',
  type: 'reatom:factory',
  description: 'Copies text and shows "copied" or "failed" for a short time.',
  categories: ['browser'],
  meta: {
    level: 'experimental',
    keywords: 'copy button, copy to clipboard, copied, share link, writeText',
  },
  files: [
    { path: './reatom-clipboard.ts' },
    { path: './reatom-clipboard.md', role: 'doc' },
    { path: './reatom-clipboard.test.ts', role: 'test' },
    { path: './reatom-clipboard.node.test.ts', role: 'test' },
    { path: './reatom-clipboard.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
