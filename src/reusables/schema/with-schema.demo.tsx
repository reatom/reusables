import { atom, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'
import { defineDemo } from '../../site/demo'
import { createTitle } from './with-schema.example'

export default defineDemo({
  hint: 'Save a padded name, then try a blank one. Check the stored value after each save.',
  usage: `const title = atom('Draft', 'title').extend(withSchema(nonBlank))

title.set('  Report  ') // 'Report'
title.set('   ') // throws, title() stays 'Report'`,
  setup: () => {
    const title = createTitle()
    const draft = atom('  Report  ', 'draft')
    const error = atom('', 'error')
    const View = reatomComponent(
      () => (
        <form
          className="demo-stack"
          onSubmit={wrap((event) => {
            event.preventDefault()
            try {
              title.set(draft())
              error.set('')
            } catch (failure) {
              if (!(failure instanceof Error && 'issues' in failure))
                throw failure
              error.set('Enter a name')
            }
          })}
        >
          <label className="demo-field">
            Name
            <input
              value={draft()}
              onChange={wrap((e) => draft.set(e.currentTarget.value))}
            />
          </label>
          <div className="demo-row">
            <button type="submit" data-primary>
              Save
            </button>
            <button type="button" onClick={wrap(() => draft.set('   '))}>
              Use spaces
            </button>
          </div>
          {error() && (
            <p className="demo-error" role="alert">
              {error()}
            </p>
          )}
          <div className="demo-row">
            <code>title()</code>
            <output>{JSON.stringify(title())}</output>
          </div>
        </form>
      ),
      'SchemaView',
    )
    return {
      View,
      trace: [title, error],
      source: [{ text: 'return next(...([checked, ...rest]', target: title }],
    }
  },
})
