import type { RegistryItem } from 'jsrepo'

export const hotWrap = {
  name: 'hotWrap',
  type: 'reatom:utility',
  description:
    'Wraps a callback and keeps its target connected until the component is removed.',
  categories: ['react'],
  meta: {
    level: 'stable',
    keywords: 'subscribe, event handler, wrap, connect, component',
    needs: '@reatom/react',
  },
  files: [
    { path: './hot-wrap.ts' },
    { path: './hot-wrap.md', role: 'doc' },
    { path: './hot-wrap.test.ts', role: 'test' },
    { path: './hot-wrap.browser.test.ts', role: 'test' },
    { path: './hot-wrap.example.tsx', role: 'example' },
  ],
} satisfies RegistryItem
