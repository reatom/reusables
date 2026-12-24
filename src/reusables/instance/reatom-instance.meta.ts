import type { RegistryItem } from 'jsrepo'

export const reatomInstance = {
  name: 'reatomInstance',
  type: 'reatom:factory',
  description: 'Creates an object while something needs it, then disposes it.',
  categories: ['state'],
  meta: {
    level: 'stable',
    keywords:
      'dispose, cleanup, socket, player, class instance, imperative, destroy',
  },
  files: [
    { path: './reatom-instance.ts' },
    { path: './reatom-instance.md', role: 'doc' },
    { path: './reatom-instance.test.ts', role: 'test' },
    {
      path: './reatom-instance.example.ts',
      role: 'example',
    },
  ],
} satisfies RegistryItem
