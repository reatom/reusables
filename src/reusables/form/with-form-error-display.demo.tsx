import {
  noop,
  reatomBoolean,
  reatomField,
  reatomForm,
  wrap,
} from '@reatom/core'
import { reatomComponent } from '@reatom/react'
import { useId } from 'react'
import { defineDemo } from '../../site/demo'
import {
  visibleFieldError,
  withFormErrorDisplay,
} from './with-form-error-display'

export default defineDemo({
  hint: 'Save an empty name. Then enter a name and save with the connection offline.',
  usage: `const form = reatomForm({ name }, { onSubmit: save })
  .extend(withFormErrorDisplay())

const inline = visibleFieldError(name)
const alert = form.alertMessage()`,
  setup() {
    const offline = reatomBoolean(true, 'offline')
    const name = reatomField('', {
      name: 'profile.name',
      validate: ({ value }) => (value.trim() ? '' : 'Enter a name'),
    })
    const form = reatomForm(
      { name },
      {
        name: 'profile',
        onSubmit(values) {
          if (offline()) throw new Error('Offline. Reconnect and try again.')
          return values.name
        },
      },
    ).extend(withFormErrorDisplay())
    const View = reatomComponent(() => {
      const id = useId()
      const error = visibleFieldError(name)
      return (
        <form
          className="demo-stack"
          onSubmit={wrap((event) => {
            event.preventDefault()
            form.submit().catch(noop)
          })}
        >
          <label className="demo-field">
            Name
            <input
              value={name.value()}
              onChange={wrap((event) => name.change(event.currentTarget.value))}
              aria-invalid={!!error}
              aria-describedby={error ? id : undefined}
            />
          </label>
          {error && (
            <span id={id} className="demo-error">
              {error}
            </span>
          )}
          <div className="demo-row">
            <button type="submit" data-primary>
              Save
            </button>
            <button type="button" onClick={wrap(() => offline.toggle())}>
              {offline() ? 'Reconnect' : 'Go offline'}
            </button>
            <output>
              {form.submitted() &&
                !form.submit.error() &&
                form.submit.data() === name.value() &&
                'Saved'}
            </output>
          </div>
          <span className="demo-error" role="alert">
            {form.alertMessage()}
          </span>
        </form>
      )
    }, 'ErrorDisplayView')
    return {
      View,
      trace: [name, form.submit.onReject, form.alertMessage, offline],
      source: [
        { text: 'const alertMessage = computed', target: form.alertMessage },
      ],
    }
  },
})
