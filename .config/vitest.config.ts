import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'
import { playwright } from '@vitest/browser-playwright'

// Set by .config/scripts/check-versions.mjs.
const coreVersion = process.env.REATOM_CORE_VERSION
const core = coreVersion && {
  '@reatom/core': resolve(
    import.meta.dirname,
    '../.var/versions',
    coreVersion,
    'node_modules/@reatom/core',
  ),
}

export default defineConfig({
  cacheDir: `.var/vitest${coreVersion ? `-${coreVersion}` : ''}`,
  resolve: {
    alias: {
      ...core,
      test: resolve(import.meta.dirname, '../src/reusables/test/test.ts'),
    },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          execArgv: ['--no-experimental-webstorage'],
          // Else @reatom/react keeps its own copy of core.
          ...(core && { server: { deps: { inline: [/@reatom\//] } } }),
          exclude: ['src/**/*.browser.test.{ts,tsx}'],
        },
      },
      {
        extends: true,
        test: {
          name: 'browser',
          exclude: ['src/**/*.node.test.ts'],
          browser: {
            headless: true,
            screenshotDirectory: '.var/screenshots',
            enabled: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
})
