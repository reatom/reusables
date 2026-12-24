import type { RegistryItem } from 'jsrepo'

export const tweakpane = {
  name: 'tweakpane',
  type: 'reatom:integration',
  description: 'Shows atoms and actions in a Tweakpane panel.',
  categories: ['tools'],
  meta: {
    level: 'experimental',
    keywords: 'gui, controls, debug panel, sliders, tune',
  },
  files: [
    {
      path: '.',
      files: [
        { path: 'index.ts' },
        { path: 'core.ts' },
        { path: 'bindings.ts' },
        { path: 'blades.ts' },
        { path: 'essentials.ts' },
        { path: 'tweakpane.md', role: 'doc' },
        { path: 'tweakpane.browser.test.ts', role: 'test' },
        { path: 'tweakpane.example.tsx', role: 'example' },
      ],
    },
  ],
} satisfies RegistryItem
