import { wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'
import { reatomHtmlRef } from './reatom-html-ref'

const search = reatomHtmlRef<HTMLInputElement>('search')

export const Search = reatomComponent(
  () => (
    <div>
      <input aria-label="Search" ref={search.ref} />
      <button type="button" onClick={wrap(() => search()?.focus())}>
        Focus search
      </button>
    </div>
  ),
  'Search',
)
