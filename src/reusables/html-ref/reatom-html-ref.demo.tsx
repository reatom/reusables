import { atom, computed, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'
import { defineDemo } from '../../site/demo'
import { reatomHtmlRef } from './reatom-html-ref'

export default defineDemo({
  hint: 'Replace or hide the field. Focus always targets the mounted input.',
  usage: `const field = reatomHtmlRef<HTMLInputElement>('field')

<input ref={field.ref} />
<button onClick={wrap(() => field()?.focus())}>Focus</button>`,
  setup: () => {
    const field = reatomHtmlRef<HTMLInputElement>('field')
    const visible = atom(true, 'visible')
    const version = atom(1, 'version')
    const attached = computed(() => field()?.id ?? 'Detached', 'attached')
    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <div className="demo-row">
            <button
              type="button"
              data-primary
              disabled={!field()}
              onClick={wrap(() => field()?.focus())}
            >
              Focus
            </button>
            <button
              type="button"
              disabled={!visible()}
              onClick={wrap(() => version.set((n) => n + 1))}
            >
              Replace
            </button>
            <button type="button" onClick={wrap(() => visible.set((v) => !v))}>
              {visible() ? 'Hide' : 'Mount'}
            </button>
          </div>
          {visible() && (
            <label className="demo-field">
              Field {version()}
              <input
                key={version()}
                id={'field-' + version()}
                ref={field.ref}
              />
            </label>
          )}
          <div className="demo-row">
            <code>field()?.id</code>
            <output>{attached()}</output>
          </div>
        </div>
      ),
      'HtmlRefView',
    )
    return { View, trace: [visible, version, attached] }
  },
})
