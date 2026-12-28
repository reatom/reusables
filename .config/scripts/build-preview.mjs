import { execFileSync } from 'node:child_process'
import { unlink, writeFile } from 'node:fs/promises'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const head = git('rev-parse', 'HEAD')
const dirty = git('status', '--porcelain')
const { CF_PAGES, CF_PAGES_BRANCH, CF_PAGES_COMMIT_SHA, CF_PAGES_URL } =
  process.env

if (CF_PAGES) {
  if (!CF_PAGES_BRANCH || CF_PAGES_BRANCH === 'main')
    throw new Error('Select a preview branch')
  if (dirty || head !== CF_PAGES_COMMIT_SHA)
    throw new Error('Checkout does not match the preview commit')
  // The registry dates each source file from its own history.
  if (git('rev-parse', '--is-shallow-repository') === 'true')
    git('fetch', '--unshallow', '--no-tags', 'origin', head)
}

const site = CF_PAGES ? new URL(CF_PAGES_URL).origin : 'http://127.0.0.1:4321'
const revision = dirty ? `dirty-${head}` : head
execFileSync('pnpm', ['build', '--site', site, '--outDir', '.var/preview'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    PUBLIC_REGISTRY_URL: site,
    PREVIEW_REVISION: revision,
  },
})
// Only the production artifact uses the custom domain.
await unlink('.var/preview/CNAME')
await writeFile('.var/preview/revision.txt', revision + '\n')
