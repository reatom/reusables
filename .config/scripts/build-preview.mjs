import { execFileSync } from 'node:child_process'
import { unlink, writeFile } from 'node:fs/promises'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const head = git('rev-parse', 'HEAD')
const dirty = git('status', '--porcelain')
const { PREVIEW_PR, PREVIEW_HEAD } = process.env

if (PREVIEW_PR || PREVIEW_HEAD) {
  if (!/^[1-9]\d*$/.test(PREVIEW_PR) || dirty || head !== PREVIEW_HEAD)
    throw new Error('Checkout does not match the preview PR')
}

const site = PREVIEW_PR
  ? `https://pr-${PREVIEW_PR}.reatom-reusables-pr.pages.dev`
  : 'http://127.0.0.1:4321'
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
