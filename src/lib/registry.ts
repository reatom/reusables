import { existsSync, readFileSync } from 'node:fs'
import { context } from '@reatom/core'
import registry from '../../registry.json'
import type { Demo } from '../site/demo'

const demos = import.meta.glob<Demo>('/src/reusables/**/*.demo.tsx', {
  import: 'default',
})
const contents = import.meta.glob<string>('/src/reusables/**/*.{ts,tsx,md}', {
  query: '?raw',
  import: 'default',
  eager: true,
})

interface Versions {
  versions: string[]
  items: Record<string, Record<string, boolean>>
}
const tested: Versions | undefined = existsSync('.var/versions.json')
  ? JSON.parse(readFileSync('.var/versions.json', 'utf8'))
  : undefined

export const registryUrl = 'https://reatom.github.io/reusables'
export const install = (name: string) => `npx jsrepo add ${registryUrl}/${name}`

/** The versions that pass: `1000.15.2 – 1001.3.0`, or a list when one fails. */
function versionRange(name: string) {
  const results = tested?.items[name]
  if (!tested || !results) return
  const passed = tested.versions.filter((version) => results[version])
  const first = tested.versions.indexOf(passed[0])
  const isRange =
    passed.length > 1 &&
    passed.every((version, i) => tested.versions[first + i] === version)
  return isRange ? `${passed[0]} – ${passed.at(-1)}` : passed.join(', ')
}

async function readItem(item: (typeof registry.items)[number]) {
  const { name, description, categories, meta } = item
  const files = item.files.map(({ path, relativePath, role }) => {
    const text = contents['/' + relativePath]
    if (text === undefined)
      throw new Error(`Missing registry file: ${relativePath}`)
    return { path, role, text, relativePath }
  })
  const sources = files.filter((f) => f.role === 'file')
  const tests = files.filter((f) => f.role === 'test')
  const doc = files.find((f) => f.role === 'doc')!
  const example = files.find((f) => f.role === 'example')
  const key = '/' + doc.relativePath.replace(/\.md$/, '.demo.tsx')
  const demo = await demos[key]?.()
  // Only serializable metadata crosses from the build into the page.
  const instance = demo && context.start(demo.setup)
  const joins =
    instance?.source?.map(({ text, target }) => {
      const matches = sources.filter((f) => f.text.includes(text))
      const file = matches[0]
      if (
        !text ||
        matches.length !== 1 ||
        file.text.indexOf(text) !== file.text.lastIndexOf(text)
      )
        throw new Error(
          `${name}: expected exactly one occurrence of "${text}" in the source`,
        )
      const line = file.text
        .slice(0, file.text.indexOf(text))
        .split('\n').length
      return {
        path: file.path,
        line,
        target: target.name,
        id: sources.indexOf(file) + '-' + line,
      }
    }) ?? []
  return {
    name,
    description,
    group: categories[0],
    ...meta,
    versions: versionRange(name),
    sources,
    tests,
    doc,
    example,
    joins,
    lines: sources.reduce(
      (sum, f) => sum + f.text.trimEnd().split('\n').length,
      0,
    ),
    testCount: tests.reduce(
      (sum, f) =>
        sum + (f.text.match(/^\s*(?:it|test)(?:\.\w+)*\(/gm)?.length ?? 0),
      0,
    ),
    demo: demo && {
      key,
      path: key.split('/').at(-1)!,
      hint: demo.hint,
      usage: demo.usage,
    },
  }
}
/** In the order of the index. */
export const groups = [
  'state',
  'async',
  'forms',
  'routing',
  'browser',
  'react',
  'tools',
  'testing',
]

export const items = (await Promise.all(registry.items.map(readItem))).sort(
  (a, b) =>
    groups.indexOf(a.group) - groups.indexOf(b.group) ||
    a.name.localeCompare(b.name),
)
export type Item = (typeof items)[number]
