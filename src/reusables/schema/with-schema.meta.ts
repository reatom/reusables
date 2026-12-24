import type { RegistryItem } from 'jsrepo'

export const withSchema = {
  name: 'withSchema',
  type: 'reatom:extension',
  description:
    'Validate and normalize atom writes with Standard Schema. Keep the last value on rejection.',
  categories: ['state'],
  meta: {
    level: 'experimental',
    keywords: 'validation parse trim normalize standard schema issues',
  },
  files: [
    { path: './with-schema.ts' },
    { path: './with-schema.md', role: 'doc' },
    { path: './with-schema.test.ts', role: 'test' },

    { path: './with-schema.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
