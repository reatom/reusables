import type { RegistryItem } from 'jsrepo'

export const withResizeObserver = {
  name: 'withResizeObserver',
  type: 'reatom:extension',
  description: 'Reads the size of an element as state.',
  categories: ['browser'],
  meta: {
    level: 'experimental',
    keywords: 'resize, element size, width, height, responsive, container',
  },
  files: [
    { path: './with-resize-observer.ts' },
    { path: './with-resize-observer.md', role: 'doc' },
    { path: './with-resize-observer.browser.test.ts', role: 'test' },
    { path: './with-resize-observer.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
