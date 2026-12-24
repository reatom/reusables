import type { RegistryItem } from 'jsrepo'

export const withFormSubmitHandler = {
  name: 'withFormSubmitHandler',
  type: 'reatom:extension',
  description:
    'Adds a submit handler that stops the page reload and can skip an unchanged form.',
  categories: ['forms'],
  meta: {
    level: 'stable',
    keywords: 'onSubmit, preventDefault, page reload, dirty, submit event',
  },
  files: [
    { path: './with-form-submit-handler.ts' },
    { path: './with-form-submit-handler.md', role: 'doc' },
    { path: './with-form-submit-handler.test.ts', role: 'test' },
    { path: './with-form-submit-handler.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
