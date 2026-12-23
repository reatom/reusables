import {
  action,
  atom,
  computed,
  reatomBoolean,
  reatomForm,
  sleep,
  withChangeHook,
  wrap,
} from '@reatom/core'
import { bindField, reatomFactoryComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import { withFormAutoSubmit } from './with-form-auto-submit'

export default defineDemo({
  hint: 'Type in the field and stop: the server gets the name after half a second.',
  usage: `const profile = reatomForm({ name: 'Ada' }, { onSubmit: save }).extend(
  withFormAutoSubmit({ debounceMs: 500 }),
)

const Profile = reatomFactoryComponent(() => {
  profile.waitAutoSubmit()
  return () => <input {...bindField(profile.fields.name)} />
})`,
  setup: () => {
    // The server is fake: a value, a delay and a switch that makes it fail.
    const serverName = atom('Ada', 'server.name')
    const serverFails = reatomBoolean(false, 'server.fails')

    const profile = reatomForm(
      { name: 'Ada' },
      {
        name: 'profile',
        onSubmit: async ({ name }) => {
          await wrap(sleep(600))
          if (serverFails()) throw new Error('The server failed')
          serverName.set(name)
        },
      },
    ).extend(withFormAutoSubmit({ debounceMs: 500 }))
    const { name } = profile.fields

    const submitEachChange = action(() => {}, 'withoutItem.submit')
    name.extend(withChangeHook(() => void submitEachChange()))

    const status = computed(() => {
      if (profile.submit.pending() > 0) return 'saving'
      if (profile.submit.error()) return 'not saved'
      return profile.focus().dirty ? 'changed' : 'saved'
    }, 'status')

    const View = reatomFactoryComponent(() => {
      void profile.waitAutoSubmit()

      return () => {
        const { error: _, ...input } = bindField(name)
        const error = profile.submit.error()
        return (
          <div className="demo-stack">
            <label className="demo-field">
              Name
              <input type="text" autoComplete="off" {...input} />
            </label>
            <dl className="demo-state">
              <dt>Form</dt>
              <dd>{status()}</dd>
              <dt>Name on the server</dt>
              <dd>{serverName()}</dd>
            </dl>
            <label className="demo-row">
              <input
                type="checkbox"
                role="switch"
                checked={serverFails()}
                onChange={wrap((event) =>
                  serverFails.set(event.currentTarget.checked),
                )}
              />
              Server fails
            </label>
            {error && (
              <p className="demo-error" role="alert">
                {error.message}. The next change sends the name again.
              </p>
            )}
          </div>
        )
      }
    }, 'AutoSubmitView')

    const Row = reatomFactoryComponent(() => {
      void profile.waitAutoSubmit()

      return () => {
        const { error: _, ...input } = bindField(name)
        return (
          <div className="demo-row">
            <input
              type="text"
              aria-label="Name"
              autoComplete="off"
              size={10}
              {...input}
            />
            <output>{status()}</output>
          </div>
        )
      }
    }, 'AutoSubmitRow')

    return {
      View,
      Row,
      trace: [name, profile.submit, serverName, name.initState],
      source: [{ text: 'form.submit().then(', target: profile.submit }],
      time: { with: [name, profile.submit], without: [submitEachChange] },
    }
  },
})
