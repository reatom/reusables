import type { RegistryItem } from 'jsrepo'

export const withEveryFrame = {
  name: 'withEveryFrame',
  type: 'reatom:extension',
  description:
    'Run a callback on each animation frame while an element is mounted.',
  categories: ['browser'],
  meta: {
    level: 'experimental',
    keywords: 'requestAnimationFrame raf render loop animation element cleanup',
  },
  files: [
    { path: './with-every-frame.ts' },
    { path: './with-every-frame.md', role: 'doc' },
    { path: './with-every-frame.browser.test.ts', role: 'test' },

    { path: './with-every-frame.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
