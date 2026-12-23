import type { RegistryItem } from 'jsrepo'

export const withInstance = {
  name: 'withInstance',
  type: 'reatom:extension',
  description:
    'Builds an object from an atom value and disposes the old one after a change.',
  categories: ['state'],
  meta: {
    level: 'stable',
    keywords: 'dispose, recreate, formatter, chart, editor, class instance',
  },
  files: [
    { path: './with-instance.ts' },
    { path: './with-instance.md', role: 'doc' },
    { path: './with-instance.test.ts', role: 'test' },
    {
      path: './with-instance.example.ts',
      role: 'example',
    },
  ],
} satisfies RegistryItem
