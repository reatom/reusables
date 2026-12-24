import { computed, type Action } from '@reatom/core'

export interface CommandOptions {
  label: () => string
  shortcut?: () => string | null
  available?: () => boolean
  checked?: () => boolean
}

export const withCommand =
  ({ label, shortcut, available, checked }: CommandOptions) =>
  <Result>(target: Action<[], Result>) => ({
    label: computed(() => label(), `${target.name}.label`),
    shortcut: computed(() => shortcut?.() ?? null, `${target.name}.shortcut`),
    available: computed(
      () => available?.() ?? true,
      `${target.name}.available`,
    ),
    checked: computed(() => checked?.() ?? null, `${target.name}.checked`),
  })
