import { atom, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { reatomStickToBottom } from './reatom-stick-to-bottom'

const lines = atom<string[]>([], 'lines')
const log = reatomStickToBottom('log')

export const BuildLog = reatomComponent(
  () => (
    <section>
      <div ref={log.ref} tabIndex={0} style={{ height: 300, overflow: 'auto' }}>
        <pre>{lines().join('\n')}</pre>
      </div>
      {!log.isFollowing() && (
        <button type="button" onClick={wrap(() => log.scrollToEnd())}>
          Jump to latest
        </button>
      )}
    </section>
  ),
  'BuildLog',
)
