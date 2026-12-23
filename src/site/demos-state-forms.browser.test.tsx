import { clearStack, context } from '@reatom/core'
import { reatomContext } from '@reatom/react'
import type { ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import { beforeAll, expect, onTestFinished, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'

import withFormAutoFocusOnError from '../reusables/form/with-form-auto-focus-on-error.demo'
import withFormAutoSubmit from '../reusables/form/with-form-auto-submit.demo'
import withFormSubmitHandler from '../reusables/form/with-form-submit-handler.demo'
import withFormUnsavedWarning from '../reusables/form/with-form-unsaved-warning.demo'
import reatomInstance from '../reusables/instance/reatom-instance.demo'
import withInstance from '../reusables/instance/with-instance.demo'
import withRefetchOn from '../reusables/refetch/with-refetch-on.demo'
import withReset from '../reusables/reset/with-reset.demo'
import reatomTimer from '../reusables/timer/reatom-timer.demo'
import type { Demo } from './demo'

beforeAll(() => {
  clearStack()
})

const mount = (demo: Demo, part: 'View' | 'Row' = 'View') => {
  const frame = context.start()
  const instance = frame.run(() => demo.setup())
  const Part = instance[part] as ComponentType
  const host = document.body.appendChild(document.createElement('div'))
  const root = createRoot(host)
  root.render(
    <reatomContext.Provider value={frame}>
      <Part />
    </reatomContext.Provider>,
  )
  const unmount = () => root.unmount()
  onTestFinished(() => {
    unmount()
    host.remove()
  })
  return { screen: page.elementLocator(host), unmount }
}

/** The value next to a name in a `demo-state` list. */
const valueOf = (name: string) => () =>
  [...document.querySelectorAll('dt')].find((dt) => dt.textContent === name)
    ?.nextElementSibling?.textContent

const button = (name: string) => page.getByRole('button', { name, exact: true })

test('withReset: Reset returns to the initial value', async () => {
  const { screen } = mount(withReset)
  await button('Zoom in').click()
  await button('Zoom in').click()
  await expect.element(screen.getByRole('status')).toHaveTextContent('150%')
  await button('Reset').click()
  await expect.element(screen.getByRole('status')).toHaveTextContent('100%')
})

test('reatomInstance: a new room replaces the socket, a closed chat closes it', async () => {
  const { screen } = mount(reatomInstance)
  const list = screen.getByRole('list')
  await expect.element(list).toHaveTextContent('#1 general: open')
  await button('random').click()
  await expect
    .element(list)
    .toHaveTextContent('#1 general: closed#2 random: open')
  await screen.getByRole('switch', { name: 'Chat' }).click()
  await expect
    .element(list)
    .toHaveTextContent('#1 general: closed#2 random: closed')
  await expect
    .element(screen.getByRole('status'))
    .toHaveTextContent('no socket')
})

test('withInstance: a new color revokes the old image URL', async () => {
  const { screen } = mount(withInstance)
  const image = screen.getByRole('img')
  await expect.element(image).toHaveAccessibleName('teal circle')
  const oldUrl = image.element().getAttribute('src')!
  expect((await fetch(oldUrl)).ok).toBe(true)

  await button('orange').click()
  await expect.element(image).toHaveAccessibleName('orange circle')
  const states = () =>
    screen
      .getByRole('listitem')
      .elements()
      .map((item) => item.textContent.split(' ').slice(1).join(' '))
  await expect.poll(states).toEqual(['revoked', 'in use'])
  await expect(fetch(oldUrl)).rejects.toThrow()
  expect((await fetch(image.element().getAttribute('src')!)).ok).toBe(true)
})

test('reatomTimer: a pause holds the time left', async () => {
  const { screen } = mount(reatomTimer)
  const time = screen.getByRole('timer')
  await button('Start').click()
  await expect.element(time, { timeout: 3000 }).toHaveTextContent('9 s')
  await button('Pause').click()
  const paused = time.element().textContent
  await new Promise((resolve) => setTimeout(resolve, 1500))
  expect(time.element().textContent).toBe(paused)
  await button('+5 s').click()
  await expect.element(time).toHaveTextContent('14 s')
  await button('Resume').click()
  await expect.element(time, { timeout: 3000 }).toHaveTextContent('13 s')
  await button('Stop').click()
  await expect.element(time).toHaveTextContent('0 s')
  await expect
    .poll(valueOf('await rest.start()'), { timeout: 3000 })
    .toBe('false')
})

test('withRefetchOn: two signals make one refetch', async () => {
  mount(withRefetchOn)
  await expect.poll(valueOf('Orders on the server')).toBe('13')
  await button('Tab gets focus').click()
  await button('Socket message').click()
  await expect.poll(valueOf('Signals')).toBe('2')
  expect(valueOf('Refetches')()).toBe('0')
  await expect.poll(valueOf('Refetches'), { timeout: 3000 }).toBe('1')
  await expect.poll(valueOf('Orders on the server')).toBe('14')
  expect(valueOf('Refetches')()).toBe('1')
})

test('withFormAutoSubmit: the server gets the text after the typing stops', async () => {
  const { screen } = mount(withFormAutoSubmit)
  const field = screen.getByRole('textbox', { name: 'Name' })
  await userEvent.type(field, ' L')
  await expect.poll(valueOf('Form')).toBe('changed')
  expect(valueOf('Name on the server')()).toBe('Ada')
  await expect
    .poll(valueOf('Name on the server'), { timeout: 3000 })
    .toBe('Ada L')
  await expect.poll(valueOf('Form')).toBe('saved')

  await screen.getByRole('switch', { name: 'Server fails' }).click()
  await userEvent.type(field, 'o')
  await expect
    .element(screen.getByRole('alert'), { timeout: 3000 })
    .toHaveTextContent(
      'The server failed. The next change sends the name again.',
    )
  expect(valueOf('Name on the server')()).toBe('Ada L')
})

test('withFormAutoFocusOnError: the first field with an error gets the focus', async () => {
  const { screen } = mount(withFormAutoFocusOnError)
  const name = screen.getByRole('textbox', { name: 'Name' })
  const email = screen.getByRole('textbox', { name: 'Email' })
  await button('Sign up').click()
  await expect.element(name).toHaveFocus()
  await userEvent.type(name, 'Ada')
  await button('Sign up').click()
  await expect.element(email).toHaveFocus()
  await userEvent.type(email, 'ada@example.com')
  await button('Sign up').click()
  await expect.element(screen.getByRole('status')).toHaveTextContent('sent')
})

test('withFormSubmitHandler: a form without changes sends nothing', async () => {
  const { screen } = mount(withFormSubmitHandler)
  await button('Save').click()
  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent('No changes to save')
  expect(valueOf('Requests to the server')()).toBe('0')
  await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), ' L')
  await button('Save').click()
  await expect.poll(valueOf('Requests to the server')).toBe('1')
  await expect.poll(valueOf('Form')).toBe('not changed')
  await button('Save').click()
  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent('No changes to save')
  expect(valueOf('Requests to the server')()).toBe('1')
})

test('withFormUnsavedWarning: the browser asks only with unsaved changes', async () => {
  const { screen, unmount } = mount(withFormUnsavedWarning)
  await button('Close tab').click()
  await expect.poll(valueOf('Browser')).toBe('closes the tab at once')
  await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), ' L')
  await expect.poll(valueOf('Browser')).toBe('–')
  await button('Close tab').click()
  await expect.poll(valueOf('Browser')).toBe('asks “Leave site?”')

  unmount()
  const event = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(event)
  expect(event.defaultPrevented).toBe(false)
})
