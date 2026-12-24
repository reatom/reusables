import type { RegistryItem } from 'jsrepo'

export const withFormAutoSubmit = {
  name: 'withFormAutoSubmit',
  type: 'reatom:extension',
  description: 'Submits a form after its values stop changing.',
  categories: ['forms'],
  meta: {
    level: 'stable',
    keywords: 'autosave, save automatically, debounce, submit without button',
  },
  files: [
    { path: './with-form-auto-submit.ts' },
    { path: './with-form-auto-submit.md', role: 'doc' },
    { path: './with-form-auto-submit.test.ts', role: 'test' },
    { path: './with-form-auto-submit.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
