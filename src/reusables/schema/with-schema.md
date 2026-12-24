# withSchema

Validate and normalize atom writes with Standard Schema. Keep the last value on rejection.

## `withSchema(schema)`

### Parameters

Pass a synchronous Standard Schema whose input and output match the atom's state type. A validator can normalize the value, for example by trimming whitespace.

### Returns

An extension for a writable atom. Both `.set(value)` and `.set(previous => next)` return the validated output. On failure, the write throws an error with the schema's original `issues` array. Subscribers keep the last accepted value.

### Example

```ts
import { atom } from '@reatom/core'
import type { StandardSchemaV1 } from '@standard-schema/spec'
import { withSchema } from '#reatom/extension/with-schema'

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
const title = createTitle()
title.set('  Report  ') // 'Report'
```

### Notes

Use `@reatom/core` 1001.0.0 or later. On 1000.15.2 a rejected write can leave the atom in an error state.

The initial value and reads skip validation. With `withParams`, the schema checks the argument of `set`, not the converted value. An async validator causes a synchronous `TypeError`. Keep validators and updaters pure. The extension does not clone objects.
