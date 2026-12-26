import type { RegistryItem } from 'jsrepo'

export const reatomStickToBottom = {
  name: 'reatomStickToBottom',
  type: 'reatom:factory',
  description:
    'Keeps a chat or a log at its end while it grows, until the user scrolls up.',
  categories: ['browser'],
  meta: {
    level: 'experimental',
    keywords:
      'auto scroll, scroll to bottom, chat, streaming, log tail, follow output, sticky, jump to latest',
  },
  files: [
    { path: './reatom-stick-to-bottom.ts' },
    { path: './reatom-stick-to-bottom.md', role: 'doc' },
    { path: './reatom-stick-to-bottom.test.ts', role: 'test' },
    { path: './reatom-stick-to-bottom.browser.test.ts', role: 'test' },
    { path: './reatom-stick-to-bottom.example.tsx', role: 'example' },
  ],
} satisfies RegistryItem
