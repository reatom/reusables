import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'

const page = new URL(process.argv[2] ?? 'http://127.0.0.1:4321')
const head =
  process.argv[3] ??
  execFileSync('git', ['rev-parse', 'HEAD'], {
    encoding: 'utf8',
  }).trim()

async function read(url) {
  const response = await fetch(url, {
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  })
  assert.equal(response.status, 200, `${url} returned ${response.status}`)
  return response.text()
}

const revision = await read(new URL('/revision.txt', page))
assert.equal(
  revision.trim(),
  head,
  'Preview does not match the expected commit',
)
const html = await read(page)
assert.ok(
  html.includes(`<title>Preview ${head.slice(0, 9)} · `),
  `${page} does not show the preview commit`,
)
console.log(`Verified ${page} at ${head}`)
