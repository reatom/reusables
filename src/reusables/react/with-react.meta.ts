import type { RegistryItem } from 'jsrepo'

export const withReact = {
  name: 'withReact',
  type: 'reatom:extension',
  description: 'Adds a useReact hook to an atom or an action.',
  categories: ['react'],
  meta: {
    level: 'experimental',
    keywords: 'hook, zustand, useAtom, useAction',
    needs: 'react',
  },
  files: [
    { path: './with-react.ts' },
    { path: './with-react.md', role: 'doc' },
    { path: './with-react.test.ts', role: 'test' },
    { path: './with-react.example.tsx', role: 'example' },
  ],
} satisfies RegistryItem
