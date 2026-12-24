import type { RegistryItem } from 'jsrepo'

export const withBreadcrumb = {
  name: 'withBreadcrumb',
  type: 'reatom:extension',
  description: 'Builds breadcrumbs from the routes that match the URL.',
  categories: ['routing'],
  meta: {
    level: 'experimental',
    keywords:
      'breadcrumbs, header trail, navigation path, page name, dynamic label, back link',
  },
  files: [
    { path: './with-breadcrumb.ts' },
    { path: './with-breadcrumb.md', role: 'doc' },
    { path: './with-breadcrumb.test.ts', role: 'test' },
    { path: './with-breadcrumb.example.tsx', role: 'example' },
  ],
} satisfies RegistryItem
