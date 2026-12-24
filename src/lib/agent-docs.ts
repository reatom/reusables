import registry from '../../registry.json'
import { directSource, registryUrl as site } from './install'

/** The registry as plain text, for agents: `/llms.txt` and `/<item>.md`. */

const repo = 'https://github.com/reatom/reusables'
const files = import.meta.glob('/src/reusables/**/*.{ts,tsx,md}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

type File = { role?: string; path: string; relativePath: string }
type Item = Omit<(typeof registry.items)[number], 'files' | 'meta'> & {
  files: Array<File & { files?: File[] }>
  meta: Record<string, string | undefined>
}

const items = registry.items as unknown as Item[]

const filesOf = (item: Item) =>
  item.files.flatMap((file) =>
    file.files
      ? file.files.map((nested) => ({
          role: nested.role ?? 'file',
          path: `${file.relativePath}/${nested.path}`,
        }))
      : { role: file.role ?? 'file', path: file.relativePath },
  )

const read = (path: string) => {
  const content = files[`/${path}`]
  if (content === undefined) throw new Error(`No file ${path}`)
  return content.trim()
}

export const itemNames = items.map((item) => item.name)

export const itemMarkdown = (name: string) => {
  const item = items.find((item) => item.name === name)!
  const sources = filesOf(item).filter((file) => file.role === 'file')
  const doc = filesOf(item).find((file) => file.role === 'doc')

  return `${doc ? read(doc.path) : `# ${name}`}

## Facts

- Level: ${item.meta.level}
- Needs: \`@reatom/core\` 1001${item.meta.needs ? `, ${item.meta.needs}` : ''}
${item.registryDependencies.length ? `- Also installs: ${item.registryDependencies.map((name) => `[${name}](${site}/${name}.md)`).join(', ')}\n` : ''}${item.meta.nextCore ? `- The next release of \`@reatom/core\` has \`${item.meta.nextCore}\`, which replaces this item.\n` : ''}
## Install with jsrepo

\`\`\`sh
npx jsrepo add ${site}/${name}
\`\`\`

This needs \`jsrepo\` as a dev dependency and a \`jsrepo.config.ts\`:
\`npm install -D jsrepo && npx jsrepo init ${site}\`.

## Install without jsrepo

${directSource(name)}

## Update a changed copy

The first line of the copy names the commit it was made from. For each source
file, get the old and the new original:

${sources
  .map(
    ({ path }) =>
      `- old: \`https://raw.githubusercontent.com/reatom/reusables/<commit>/${path}\`
  new: \`https://raw.githubusercontent.com/reatom/reusables/main/${path}\``,
  )
  .join('\n')}

Remove the first line of the copy, then merge. The order of the files matters:

\`\`\`sh
git merge-file <copy> <old> <new>
\`\`\`

The command changes the copy and marks conflicts with \`<<<<<<<\`. Paths of
imports from other items can conflict: keep those of the copy. Then write the
first line again with the new commit.

For a copy without own changes, \`npx jsrepo update ${name}\` is enough.

## Source

${sources.map(({ path }) => `[${path.split('/').at(-1)}](${repo}/blob/main/${path})\n\n\`\`\`ts\n${read(path)}\n\`\`\``).join('\n\n')}
`
}

export const llmsTxt = () => {
  const groups = Map.groupBy(items, (item) => item.categories[0]!)

  return `# Reatom reusables

> Source files for the state manager Reatom (\`@reatom/core\` 1001). They are copied into a project, not installed as a package.

With jsrepo, run \`npx jsrepo add ${site}/<name>\`. Without jsrepo, fetch \`${site}/<name>.json\` and use the entries in \`files\` with role \`file\`. Each page below includes both installation methods, source and update instructions.

Reatom itself: https://reatom.dev/llms.txt

${[...groups]
  .map(
    ([group, items]) =>
      `## ${group[0]!.toUpperCase()}${group.slice(1)}\n\n${items
        .map(
          (item) =>
            `- [${item.name}](${site}/${item.name}.md): ${item.description} Also: ${item.meta.keywords}.`,
        )
        .join('\n')}`,
  )
  .join('\n\n')}
`
}
