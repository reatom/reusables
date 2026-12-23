import type { RegistryItem } from 'jsrepo'

export const withFormSavedState = {
  name: 'withFormSavedState',
  type: 'reatom:extension',
  description: 'After a successful submit the form is no longer dirty.',
  categories: ['forms'],
  meta: {
    level: 'experimental',
    keywords:
      'dirty after save, unsaved changes, initial values, reset to saved, edit form',
  },
  files: [
    { path: './with-form-saved-state.ts' },
    { path: './with-form-saved-state.md', role: 'doc' },
    { path: './with-form-saved-state.test.ts', role: 'test' },
    { path: './with-form-saved-state.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
