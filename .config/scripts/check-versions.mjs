// Runs the tests of all items against several versions of @reatom/core and
// writes the result to .var/versions.json. The site shows it on each item.
//
//   pnpm test:versions            all versions of .config/core-versions.json
//   pnpm test:versions 1001.3.0   only these
import { spawn } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const all = JSON.parse(
  await readFile(path.join(root, '.config/core-versions.json'), 'utf8'),
)
const versions = process.argv.length > 2 ? process.argv.slice(2) : all

const run = (command, args, options) =>
  new Promise((resolve) => {
    const child = spawn(command, args, { stdio: 'pipe', ...options })
    let output = ''
    child.stdout.on('data', (data) => (output += data))
    child.stderr.on('data', (data) => (output += data))
    child.on('close', (code) => resolve({ code, output }))
  })

const { items } = JSON.parse(
  await readFile(path.join(root, 'registry.json'), 'utf8'),
)
// `form/with-form-auto-submit` leads from each of its test files to the item.
const baseOf = (file) =>
  path.join(path.dirname(file), path.basename(file).split('.')[0])
const itemOf = new Map(
  items.flatMap((item) =>
    item.files
      .flatMap((file) =>
        file.files
          ? file.files.map((nested) =>
              path.join(file.relativePath, nested.path),
            )
          : file.relativePath,
      )
      .map((file) => [baseOf(file), item.name]),
  ),
)

const results = {}
const check = async (version) => {
  const dir = path.join(root, '.var/versions', version)
  await mkdir(dir, { recursive: true })
  await writeFile(
    path.join(dir, 'package.json'),
    JSON.stringify({
      private: true,
      dependencies: { '@reatom/core': version },
    }),
  )
  const install = await run(
    'pnpm',
    ['install', '--ignore-workspace', '--prefer-offline'],
    { cwd: dir },
  )
  if (install.code) throw new Error(`${version}: ${install.output}`)

  const report = path.join(dir, 'report.json')
  await run(
    'pnpm',
    [
      'exec',
      'vitest',
      'run',
      '--config',
      '.config/vitest.config.ts',
      '--reporter=json',
      `--outputFile=${report}`,
      'src/reusables',
    ],
    { cwd: root, env: { ...process.env, REATOM_CORE_VERSION: version } },
  )
  const { testResults } = JSON.parse(await readFile(report, 'utf8'))
  const failed = []
  for (const file of testResults) {
    const relative = path.relative(root, file.name)
    const item = itemOf.get(baseOf(relative))
    if (!item) throw new Error(`No item has the test ${relative}`)
    const passed = file.status === 'passed'
    results[item] ??= {}
    results[item][version] = (results[item][version] ?? true) && passed
    if (!passed) failed.push(relative)
  }
  console.log(
    `${version}: ${testResults.length} test files, ${failed.length} failed`,
  )
  for (const file of new Set(failed)) console.log(`  ${file}`)
}

// Two at once: each run starts its own browser.
const queue = [...versions]
await Promise.all(
  [1, 2].map(async () => {
    while (queue.length) await check(queue.shift())
  }),
)

await writeFile(
  path.join(root, '.var/versions.json'),
  JSON.stringify({ versions, items: results }, null, 2),
)
if (Object.values(results).some((byVersion) => !byVersion[versions.at(-1)])) {
  console.error(`Items fail on the newest version, ${versions.at(-1)}.`)
  process.exitCode = 1
}
