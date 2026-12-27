import { action, computed, reatomMap } from '@reatom/core'

type Source = string | number

export function reatomPressed<Value>(name: string) {
  const sources = reatomMap<Source, Value>([], `${name}.sources`)

  return computed<readonly Value[]>(
    () => [...sources().values()].reverse(),
    name,
  ).extend(() => ({
    press: action((id: Source, value: Value) => {
      if (sources().has(id)) return false
      sources.set(id, value)
      return true
    }, `${name}.press`),
    release: action((id?: Source) => {
      if (id !== undefined) sources.delete(id)
      else if (sources().size) sources.clear()
    }, `${name}.release`),
  }))
}
