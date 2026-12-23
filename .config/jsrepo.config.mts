import { defineConfig, type Output, type RegistryItem } from 'jsrepo'
import { distributed, repository } from 'jsrepo/outputs'
import { execFileSync } from 'node:child_process'
import { readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const homepage = 'https://reatom.github.io/reusables'
const items = await loadRegistryItems(path.join(rootDir, 'src', 'reusables'))

export default defineConfig({
  registry: {
    name: '@reatom/reusables',
    homepage: 'https://reatom.dev',
    bugs: 'https://github.com/reatom/reusables/issues',
    items,
    // `registry.json` feeds the site build. `public/*.json` is published with the
    // site and is what users install from. Both are generated and gitignored.
    outputs: [repository(), published('./public')],
    excludeDeps: ['@reatom/core', '@reatom/react'],
    defaultPaths: {
      'reatom:utility': 'src/reatom',
      'reatom:factory': 'src/reatom',
      'reatom:extension': 'src/reatom',
      'reatom:integration': 'src/reatom',
    },
  },
})

/**
 * The `distributed` output with a first line in each source file. It names the
 * item and the commit of its last change, so a copy in a project tells which
 * version it is.
 */
function published(dir: string): Output {
  const output = distributed({ dir })
  return {
    ...output,
    output: (result, options) =>
      output.output(
        {
          ...result,
          items: result.items.map((item) => ({
            ...item,
            files: item.files.map((file) =>
              file.role === 'file'
                ? { ...file, content: `${versionLine(item)}\n${file.content}` }
                : file,
            ),
          })),
        },
        options,
      ),
  }
}

function versionLine(item: { name: string; basePath?: string }): string {
  const source = items.find(({ name }) => name === item.name)!
  const paths = source.files.map((file) => file.path)
  const commit = execFileSync(
    'git',
    [
      'log',
      '-1',
      '--format=%h',
      '--abbrev=9',
      '--',
      ...paths,
      ':!*.meta.ts',
      ':!*.demo.tsx',
    ],
    { cwd: rootDir, encoding: 'utf8' },
  ).trim()
  return `// ${homepage}/${item.name} ${commit || 'local'}`
}

function assertFacts(item: RegistryItem): void {
  const missing = [
    !item.description && 'description',
    !item.categories?.length && 'categories',
    !item.meta?.keywords && 'meta.keywords',
    !['experimental', 'stable', 'replaced'].includes(item.meta?.level ?? '') &&
      'meta.level (experimental, stable or replaced)',
    JSON.stringify(item).includes('TODO') && 'text in place of TODO',
  ].filter(Boolean)
  if (missing.length)
    throw new Error(`${item.name} needs ${missing.join(', ')}`)
}

async function loadRegistryItems(baseDir: string): Promise<RegistryItem[]> {
  const metaFiles = (await findMetaFiles(baseDir)).sort()
  const modules = await Promise.all(
    metaFiles.map(async (filePath) => {
      const module = await import(pathToFileURL(filePath).href)
      return { filePath, module }
    }),
  )

  const items: RegistryItem[] = []

  for (const { filePath, module } of modules) {
    const metaDir = path.dirname(filePath)

    for (const value of Object.values(module)) {
      if (isRegistryItem(value)) {
        if (process.env.CI) assertFacts(value)
        items.push(resolveRegistryItemPaths(value, metaDir))
      }
    }
  }

  return items
}

async function findMetaFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true })
  const matches: string[] = []
  const metaPattern = /\.meta\.(?:c|m)?(?:ts|js)$/

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name)

    if (entry.isDirectory()) {
      matches.push(...(await findMetaFiles(fullPath)))
      continue
    }

    if (entry.isFile() && metaPattern.test(entry.name)) {
      matches.push(fullPath)
    }
  }

  return matches
}

function isRegistryItem(value: unknown): value is RegistryItem {
  return (
    typeof value === 'object' &&
    value !== null &&
    'name' in value &&
    'files' in value
  )
}

function resolveRegistryItemPaths(
  item: RegistryItem,
  metaDir: string,
): RegistryItem {
  return {
    ...item,
    files: item.files.map((file) => ({
      ...file,
      path: toRegistryPath(metaDir, file.path),
    })),
  }
}

function toRegistryPath(metaDir: string, filePath: string): string {
  const resolved = path.isAbsolute(filePath)
    ? filePath
    : filePath.startsWith('.')
      ? path.resolve(metaDir, filePath)
      : path.resolve(rootDir, filePath)

  return path.relative(rootDir, resolved)
}
