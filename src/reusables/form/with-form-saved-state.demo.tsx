import { atom, noop, reatomForm, sleep, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import { withFormSavedState } from './with-form-saved-state'

export default defineDemo({
  hint: 'Change the name and press Save. Then save again and type during the save.',
  usage: `const form = reatomForm(
  { name: 'Ada' },
  { onSubmit: async (state) => await wrap(sendToServer(state)) },
).extend(withFormSavedState())

<button disabled={!form.focus().dirty} onClick={wrap(() => form.submit())}>
  Save
</button>`,
  setup: () => {
    const isOffline = atom(false, 'isOffline')
    const form = reatomForm(
      { name: 'Ada' },
      {
        name: 'form',
        onSubmit: async () => {
          await wrap(sleep(1500))
          if (isOffline()) throw new Error('Not saved: no connection')
        },
      },
    ).extend(withFormSavedState())
    const { name } = form.fields

    const getState = () => {
      if (!form.submit.ready()) return 'saving'
      return form.focus().dirty ? 'not saved' : 'saved'
    }
    const save = wrap(() => void form.submit().catch(noop))

    const NameInput = reatomComponent(
      () => (
        <input
          aria-label="Name"
          value={name.value()}
          onChange={wrap((event) => name.change(event.currentTarget.value))}
        />
      ),
      'NameInput',
    )

    const SaveButton = reatomComponent(
      () => (
        <button
          type="button"
          data-primary
          disabled={!form.focus().dirty || !form.submit.ready()}
          onClick={save}
        >
          Save
        </button>
      ),
      'SaveButton',
    )

    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <label className="demo-field">
            Name
            <NameInput />
          </label>
          <div className="demo-row">
            <SaveButton />
            <button
              type="button"
              disabled={!form.focus().dirty}
              onClick={wrap(() => form.reset())}
            >
              Reset
            </button>
            <output className="demo-state">{getState()}</output>
          </div>
          <div className="demo-row">
            <code>name.initState()</code>
            <output className="demo-value">{name.initState()}</output>
          </div>
          <label className="demo-row">
            <input
              type="checkbox"
              checked={isOffline()}
              onChange={wrap((event) =>
                isOffline.set(event.currentTarget.checked),
              )}
            />
            the save fails
          </label>
          {form.submit.error() && (
            <p className="demo-error">{form.submit.error()?.message}</p>
          )}
        </div>
      ),
      'SavedStateView',
    )

    const Row = reatomComponent(
      () => (
        <div className="demo-row">
          <NameInput />
          <SaveButton />
          <output className="demo-state">{getState()}</output>
        </div>
      ),
      'SavedStateRow',
    )

    return {
      View,
      Row,
      trace: [name, form.submit, name.initState],
      source: [{ text: 'field.initState.set(value)', target: name.initState }],
    }
  },
})
