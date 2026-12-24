import { atom } from '@reatom/core'
import type { StandardSchemaV1 } from '@standard-schema/spec'
import { withSchema } from './with-schema'

export const nonBlank: StandardSchemaV1<string> = {
  '~standard': {
    version: 1,
    vendor: 'example',
    validate: (input) =>
      typeof input === 'string' && input.trim()
        ? { value: input.trim() }
        : { issues: [{ message: 'Enter a name' }] },
  },
}

export const createTitle = () =>
  atom('Draft', 'title').extend(withSchema(nonBlank))
