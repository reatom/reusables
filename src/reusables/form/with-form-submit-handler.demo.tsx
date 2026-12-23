import { atom, reatomForm, sleep, wrap } from '@reatom/core'
import { bindField, reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import { withFormSubmitHandler } from './with-form-submit-handler'

export default defineDemo({
  hint: 'Press Save, then change the name and press Save again.',
  usage: `const profile = reatomForm(
  { name: 'Ada' },
  { name: 'profile', onSubmit: (values) => api.save(values) },
).extend(withFormSubmitHandler({ requireDirty: 'No changes to save' }))

<form onSubmit={wrap(profile.handleSubmit)}>`,
  setup: () => {
    // The server is fake: it only counts the requests.
    const requests = atom(0, 'server.requests')

    const profile = reatomForm(
      { name: 'Ada' },
      {
        name: 'profile',
        onSubmit: async ({ name }) => {
          requests.set((count) => count + 1)
          await wrap(sleep(300))
          profile.fields.name.initState.set(name)
        },
      },
    ).extend(withFormSubmitHandler({ requireDirty: 'No changes to save' }))
    const { name } = profile.fields

    const View = reatomComponent(() => {
      const { error: _, ...input } = bindField(name)
      const { dirty } = profile.focus()
      const error = profile.submit.error()
      return (
        <form className="demo-stack" onSubmit={wrap(profile.handleSubmit)}>
          <label className="demo-field">
            Name
            <input type="text" autoComplete="off" {...input} />
          </label>
          <div className="demo-row">
            <button type="submit" data-primary>
              Save
            </button>
            {error && !dirty && (
              <span className="demo-error" role="alert">
                {error.message}
              </span>
            )}
          </div>
          <dl className="demo-state">
            <dt>Form</dt>
            <dd>
              {!profile.submit.ready()
                ? 'saving'
                : dirty
                  ? 'changed'
                  : 'not changed'}
            </dd>
            <dt>Requests to the server</dt>
            <dd>{requests()}</dd>
          </dl>
        </form>
      )
    }, 'SubmitHandlerView')

    const Row = reatomComponent(() => {
      const { error: _, ...input } = bindField(name)
      return (
        <form className="demo-row" onSubmit={wrap(profile.handleSubmit)}>
          <input
            type="text"
            aria-label="Name"
            autoComplete="off"
            size={8}
            {...input}
          />
          <button type="submit">Save</button>
          <output>{requests()} requests</output>
        </form>
      )
    }, 'SubmitHandlerRow')

    return {
      View,
      Row,
      trace: [name, profile.handleSubmit, profile.submit, profile.submit.error],
      source: [
        {
          text: 'if (requireDirty && !form.focus().dirty)',
          target: profile.handleSubmit,
        },
      ],
    }
  },
})
