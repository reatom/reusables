import {
  noop,
  reatomField,
  reatomForm,
  wrap,
  type FieldAtom,
} from '@reatom/core'
import { bindField, reatomComponent } from '@reatom/react'
import { useId } from 'react'

import { defineDemo } from '../../site/demo'
import { withFormAutoFocusOnError } from './with-form-auto-focus-on-error'

const required = ({ value }: { value: string }) => (value ? '' : 'Required')

export default defineDemo({
  hint: 'Press Sign up: the first empty field gets the focus.',
  usage: `const signUp = reatomForm(
  { email: reatomField('', { validate: required }) },
  { onSubmit: (values) => api.signUp(values) },
).extend(withFormAutoFocusOnError())

<input ref={(element) => signUp.fields.email.elementRef.set(element)} />`,
  setup: () => {
    const signUp = reatomForm(
      {
        name: reatomField('', { name: 'signUp.name', validate: required }),
        email: reatomField('', { name: 'signUp.email', validate: required }),
      },
      { name: 'signUp', validateOnChange: true, onSubmit: noop },
    ).extend(withFormAutoFocusOnError())
    const { name, email } = signUp.fields

    const refOf = (field: FieldAtom<string>) =>
      wrap((element: HTMLInputElement | null) => {
        field.elementRef.set(element ?? undefined)
      })
    const nameRef = refOf(name)
    const emailRef = refOf(email)

    const submit = () => {
      signUp.submit().catch(noop)
    }

    const Field = reatomComponent<{
      label: string
      field: FieldAtom<string>
      inputRef: (element: HTMLInputElement | null) => void
    }>(({ label, field, inputRef }) => {
      const { error: _, ...input } = bindField(field)
      const { error } = field.validation()
      const errorId = `${useId()}-error`
      return (
        <div>
          <label className="demo-field">
            {label}
            <input
              type="text"
              autoComplete="off"
              aria-invalid={!!error}
              aria-describedby={error ? errorId : undefined}
              ref={inputRef}
              {...input}
            />
          </label>
          {error && (
            <span className="demo-error" id={errorId}>
              {error}
            </span>
          )}
        </div>
      )
    }, 'SignUpField')

    const View = reatomComponent(
      () => (
        <form
          className="demo-stack"
          onSubmit={wrap((event) => {
            event.preventDefault()
            submit()
          })}
        >
          <Field label="Name" field={name} inputRef={nameRef} />
          <Field label="Email" field={email} inputRef={emailRef} />
          <div className="demo-row">
            <button type="submit" data-primary>
              Sign up
            </button>
            <output>
              {signUp.submitted() && !signUp.submit.error() && 'sent'}
            </output>
          </div>
        </form>
      ),
      'AutoFocusView',
    )

    return {
      View,
      trace: [signUp.submit, signUp.submit.onReject, name.focus, email.focus],
      source: [
        {
          text: 'errorField?.elementRef()?.focus()',
          target: signUp.submit.onReject,
        },
      ],
    }
  },
})
