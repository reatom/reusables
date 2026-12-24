import type { RegistryItem } from 'jsrepo'

export const withFormScrollToError = {
  name: 'withFormScrollToError',
  type: 'reatom:extension',
  description:
    'Scrolls to the first invalid input or section after a failed submit.',
  categories: ['forms'],
  meta: {
    level: 'experimental',
    keywords:
      'validation, scroll into view, focus, long form, section error, accessibility',
  },
  files: [
    { path: './with-form-scroll-to-error.ts' },
    { path: './with-form-scroll-to-error.md', role: 'doc' },
    { path: './with-form-scroll-to-error.browser.test.ts', role: 'test' },
    { path: './with-form-scroll-to-error.node.test.ts', role: 'test' },
    { path: './with-form-scroll-to-error.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
