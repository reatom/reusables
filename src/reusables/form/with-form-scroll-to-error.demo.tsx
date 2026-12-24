import { noop, reatomField, reatomForm, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'
import { useId } from 'react'
import { defineDemo } from '../../site/demo'
import { withFormScrollToError } from './with-form-scroll-to-error'

export default defineDemo({
  hint: 'Scroll down the list. Save without selecting a day to jump to the section error.',
  usage: `const form = reatomForm({ days }, 'delivery').extend(
  withFormScrollToError(() => root),
)

{error && <p tabIndex={-1} data-form-error>{error}</p>}`,
  setup() {
    let root: HTMLFormElement | null = null
    const days = reatomField<string[]>([], {
      name: 'delivery.days',
      validate: ({ value }) => (value.length ? '' : 'Select at least one day.'),
    })
    const form = reatomForm(
      { days },
      { name: 'delivery', validateOnChange: true },
    ).extend(withFormScrollToError(() => root))
    const View = reatomComponent(() => {
      const id = useId()
      const error = days.validation().error
      return (
        <form
          className="demo-stack"
          ref={(element) => {
            root = element
          }}
          onSubmit={wrap((event) => {
            event.preventDefault()
            form.submit().catch(noop)
          })}
        >
          <strong id={id}>Delivery days</strong>
          <div
            className="demo-stack"
            style={{ maxHeight: 150, overflowY: 'auto', padding: 4 }}
            role="group"
            aria-labelledby={id}
          >
            {error && (
              <p tabIndex={-1} data-form-error className="demo-error">
                {error}
              </p>
            )}
            {[
              'Monday',
              'Tuesday',
              'Wednesday',
              'Thursday',
              'Friday',
              'Saturday',
              'Sunday',
            ].map((day) => (
              <label key={day} className="demo-row">
                <input
                  type="checkbox"
                  checked={days.value().includes(day)}
                  onChange={wrap((event) => {
                    days.change(
                      event.currentTarget.checked
                        ? [...days.value(), day]
                        : days.value().filter((value) => value !== day),
                    )
                  })}
                />
                {day}
              </label>
            ))}
          </div>
          <div className="demo-row">
            <button type="submit" data-primary>
              Save days
            </button>
            <output>{days.value().length} selected</output>
          </div>
        </form>
      )
    }, 'DeliveryDaysView')
    return {
      View,
      trace: [days, form.submit.onReject, form.submit.onFulfill],
      source: [
        { text: 'form.submit.onReject.extend', target: form.submit.onReject },
      ],
    }
  },
})
