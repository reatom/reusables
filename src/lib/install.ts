export const registryUrl = (
  process.env.PUBLIC_REGISTRY_URL || 'https://reatom.github.io/reusables'
).replace(/\/+$/, '')

export const install = (name: string) => `npx jsrepo add ${registryUrl}/${name}`

export const setup = 'npm install -D jsrepo && npx jsrepo init ' + registryUrl

export function directSource(name: string) {
  return `Fetch ${registryUrl}/${name}.json. For each entry in files with role "file", copy its content to its path under src/reatom. Keep the version comment and directory structure. Repeat for each item in registryDependencies, using its name in place of ${name} in the URL. Check @reatom/core and the packages in dependencies. Adapt imports to the project and run its checks.`
}
