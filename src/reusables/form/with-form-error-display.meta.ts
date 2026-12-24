import type { RegistryItem } from 'jsrepo'

export const withFormErrorDisplay = {
  name: 'withFormErrorDisplay',
  type: 'reatom:extension',
  description:
    'Shows field errors inline and keeps other submit failures in a form alert.',
  categories: ['forms'],
  meta: {
    level: 'experimental',
    keywords: 'validation, field error, duplicate message, submit error, alert',
  },
  files: [
    { path: './with-form-error-display.ts' },
    { path: './with-form-error-display.md', role: 'doc' },
    { path: './with-form-error-display.test.ts', role: 'test' },
    { path: './with-form-error-display.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
