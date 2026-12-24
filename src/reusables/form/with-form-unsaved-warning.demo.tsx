import { action, atom, reatomForm, withComputed, wrap } from '@reatom/core'
import { bindField, reatomFactoryComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import { withFormUnsavedWarning } from './with-form-unsaved-warning'

export default defineDemo({
  hint: 'Change the name, then press Close tab, or reload this page.',
  usage: `const profile = reatomForm({ name: 'Ada' }, 'profile').extend(
  withFormUnsavedWarning(),
)

const Profile = reatomFactoryComponent(() => {
  profile.waitUnsavedWarning()
  return () => <input {...bindField(profile.fields.name)} />
})`,
  setup: () => {
    const profile = reatomForm(
      { name: 'Ada' },
      {
        name: 'profile',
        onSubmit: ({ name }) => {
          profile.fields.name.initState.set(name)
        },
      },
    ).extend(withFormUnsavedWarning())
    const { name } = profile.fields

    // Sends the event that the browser sends before a tab closes. Only the
    // answer of the browser is fake.
    const browser = atom('–', 'browser').extend(
      // The answer is old when the name or the saved name changes.
      withComputed(() => {
        name()
        name.initState()
        return '–'
      }),
    )
    const closeTab = action(() => {
      const event = new Event('beforeunload', { cancelable: true })
      window.dispatchEvent(event)
      browser.set(
        event.defaultPrevented
          ? 'asks “Leave site?”'
          : 'closes the tab at once',
      )
    }, 'closeTab')

    const View = reatomFactoryComponent(() => {
      profile.waitUnsavedWarning()

      return () => {
        const { error: _, ...input } = bindField(name)
        return (
          <form
            className="demo-stack"
            onSubmit={wrap((event) => {
              event.preventDefault()
              void profile.submit()
            })}
          >
            <label className="demo-field">
              Name
              <input type="text" autoComplete="off" {...input} />
            </label>
            <div className="demo-row">
              <button
                type="button"
                data-primary
                onClick={wrap(() => closeTab())}
              >
                Close tab
              </button>
              <button type="submit">Save</button>
            </div>
            <dl className="demo-state">
              <dt>Form</dt>
              <dd>{profile.focus().dirty ? 'not saved' : 'saved'}</dd>
              <dt>Browser</dt>
              <dd aria-live="polite">{browser()}</dd>
            </dl>
          </form>
        )
      }
    }, 'UnsavedWarningView')

    return {
      View,
      trace: [name, profile.preventNavigation, profile.submit],
      source: [
        {
          text: 'if (checkUnsaved(target))',
          target: profile.preventNavigation,
        },
      ],
    }
  },
})
