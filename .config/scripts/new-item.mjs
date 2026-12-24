// Makes the files of a new item:
//   pnpm new withExample [group]
import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const [name, group = 'state'] = process.argv.slice(2)
const groups = [
  'state',
  'async',
  'forms',
  'routing',
  'browser',
  'react',
  'tools',
  'testing',
]

const fail = (message) => {
  console.error(message)
  process.exit(1)
}
if (!name || !/^[a-z][a-zA-Z0-9]*$/.test(name))
  fail('Give a name: pnpm new withExample [group]')
if (!groups.includes(group)) fail(`Groups: ${groups.join(', ')}`)

const registry = await readFile(path.join(root, 'registry.json'), 'utf8')
if (JSON.parse(registry).items.some((item) => item.name === name))
  fail(`${name} exists`)

const file = name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
const kind = name.startsWith('with')
  ? 'extension'
  : name.startsWith('reatom')
    ? 'factory'
    : 'utility'
const dir = path.join(
  root,
  'src/reusables',
  file.replace(/^(with|reatom)-/, ''),
)
if (
  await access(dir).then(
    () => true,
    () => false,
  )
)
  fail(`${dir} exists`)

const source = {
  extension: `import type { AtomLike, Ext } from '@reatom/core'

export const ${name} =
  <Target extends AtomLike>(): Ext<Target> =>
  (target) =>
    target
`,
  factory: `import { atom, named } from '@reatom/core'

export const ${name} = (name = named('${name}')) => atom(0, name)
`,
  utility: `export const ${name} = () => {}
`,
}[kind]
const use = {
  extension: `atom(0, 'counter').extend(${name}())`,
  factory: `${name}('example')`,
  utility: `${name}()`,
}[kind]
const imports =
  kind === 'extension' ? `import { atom } from '@reatom/core'\n` : ''

const files = {
  [`${file}.ts`]: source,
  [`${file}.meta.ts`]: `import type { RegistryItem } from 'jsrepo'

export const ${name} = {
  name: '${name}',
  type: 'reatom:${kind}',
  description: 'TODO: one sentence that says what it does.',
  categories: ['${group}'],
  meta: {
    level: 'experimental',
    keywords: 'TODO: words that a person with this problem types',
  },
  files: [
    { path: './${file}.ts' },
    { path: './${file}.md', role: 'doc' },
    { path: './${file}.test.ts', role: 'test' },
    { path: './${file}.example.ts', role: 'example' },
  ],
} satisfies RegistryItem
`,
  [`${file}.md`]: `# ${name}

TODO: what it does, in one or two sentences.

## \`${name}()\`

### Parameters

### Returns

### Example

\`\`\`ts
${imports}import { ${name} } from '#reatom/${kind}/${file}'

${use}
\`\`\`

### Notes

- TODO: a limit that a user must know.
`,
  [`${file}.test.ts`]: `${imports}import { expect, test } from 'test'

import { ${name} } from './${file}'

test('TODO', () => {
  expect(${use}).toBeDefined()
})
`,
  [`${file}.example.ts`]: `${imports}
import { ${name} } from './${file}'

${use}
`,
  [`${file}.demo.tsx`]: `import { atom, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'

export default defineDemo({
  hint: 'TODO: press this and look at that.',
  usage: \`${use}\`,
  setup: () => {
    // TODO: use ${name} here.
    const counter = atom(0, 'counter')

    const View = reatomComponent(
      () => (
        <div className="demo-row">
          <code>counter</code>
          <output className="demo-value">{counter()}</output>
          <button
            type="button"
            data-primary
            onClick={wrap(() => counter.set((value) => value + 1))}
          >
            Add one
          </button>
        </div>
      ),
      '${name}View',
    )

    return { View, trace: [counter] }
  },
})
`,
}

await mkdir(dir)
for (const [name, content] of Object.entries(files))
  await writeFile(path.join(dir, name), content.replace(/^\n+/, ''))
console.log(`Made ${path.relative(root, dir)}/:
${Object.keys(files)
  .map((name) => `  ${name}`)
  .join('\n')}
Then: pnpm dev, and open http://localhost:4321/reusables/${name}/`)
