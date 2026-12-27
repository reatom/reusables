import { clearStack, context } from '@reatom/core'
import { reatomContext } from '@reatom/react'
import { createRoot } from 'react-dom/client'
import { beforeAll, expect, onTestFinished, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'

import reatomActionQueue from '../reusables/action-queue/reatom-action-queue.demo'
import withDoubleCheck from '../reusables/double-check/with-double-check.demo'
import withFormAutoFocusOnError from '../reusables/form/with-form-auto-focus-on-error.demo'
import withFormAutoSubmit from '../reusables/form/with-form-auto-submit.demo'
import withFormErrorDisplay from '../reusables/form/with-form-error-display.demo'
import withFormScrollToError from '../reusables/form/with-form-scroll-to-error.demo'
import withFormSubmitHandler from '../reusables/form/with-form-submit-handler.demo'
import withFormUnsavedWarning from '../reusables/form/with-form-unsaved-warning.demo'
import reatomInstance from '../reusables/instance/reatom-instance.demo'
import withInstance from '../reusables/instance/with-instance.demo'
import reatomLoadingIndicator from '../reusables/loading-indicator/reatom-loading-indicator.demo'
import withRefetchOn from '../reusables/refetch/with-refetch-on.demo'
import withReset from '../reusables/reset/with-reset.demo'
import reatomRowsByKey from '../reusables/rows-by-key/reatom-rows-by-key.demo'
import withSchema from '../reusables/schema/with-schema.demo'
import reatomTimer from '../reusables/timer/reatom-timer.demo'
import withUndoableCommit from '../reusables/undoable-commit/with-undoable-commit.demo'
import waitForState from '../reusables/wait-for-state/wait-for-state.demo'
import type { Demo } from './demo'

beforeAll(() => {
  clearStack()
})

const mount = (demo: Demo) => {
  const frame = context.start()
  const { View } = frame.run(() => demo.setup())
  const host = document.body.appendChild(document.createElement('div'))
  const root = createRoot(host)
  root.render(
    <reatomContext.Provider value={frame}>
      <View />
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

/** The output next to a name in a `demo-row`. */
const outputOf = (name: string) => () =>
  [...document.querySelectorAll('.demo-row')].find(
    (row) => row.firstElementChild?.textContent === name,
  )?.lastElementChild?.textContent

/** Every text that the output shows, with the time of the change. */
const recordOutput = (name: string) => {
  const read = outputOf(name)
  const seen = [{ text: read(), at: performance.now() }]
  const observer = new MutationObserver(() => {
    const text = read()
    if (text !== seen.at(-1)!.text) seen.push({ text, at: performance.now() })
  })
  observer.observe(document.body, {
    characterData: true,
    childList: true,
    subtree: true,
  })
  onTestFinished(() => observer.disconnect())
  return seen
}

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

test('withFormErrorDisplay keeps validation inline and clears the alert after retry', async () => {
  const { screen } = mount(withFormErrorDisplay)
  const alert = screen.getByRole('alert')
  await button('Save').click()
  await expect.element(screen.getByText('Enter a name')).toBeVisible()
  await expect.element(alert).toBeEmptyDOMElement()
  await userEvent.type(screen.getByRole('textbox'), 'Ada')
  await expect.element(screen.getByText('Enter a name')).not.toBeInTheDocument()
  await expect.element(alert).toBeEmptyDOMElement()
  await button('Save').click()
  await expect
    .element(alert)
    .toHaveTextContent('Offline. Reconnect and try again.')
  await button('Reconnect').click()
  await button('Save').click()
  await expect.element(screen.getByRole('status')).toHaveTextContent('Saved')
  await expect.element(alert).toBeEmptyDOMElement()
})

test('withFormScrollToError focuses the group message until a day is selected', async () => {
  const { screen } = mount(withFormScrollToError)
  const error = screen.getByText('Select at least one day.')
  await button('Save days').click()
  await expect.element(error).toHaveFocus()
  await screen.getByRole('checkbox', { name: 'Monday' }).click()
  await button('Save days').click()
  await expect.element(error).not.toBeInTheDocument()
  await expect
    .element(screen.getByRole('status'))
    .toHaveTextContent('1 selected')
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

test('withSchema: a blank name keeps the last saved title', async () => {
  const { screen } = mount(withSchema)
  const name = screen.getByRole('textbox', { name: 'Name' })
  const error = screen.getByRole('alert')
  await expect.poll(outputOf('title()')).toBe('"Draft"')

  await button('Save').click()
  await expect.poll(outputOf('title()')).toBe('"Report"')

  await button('Use spaces').click()
  await expect.element(name).toHaveValue('   ')
  await button('Save').click()
  await expect.element(error).toHaveTextContent('Enter a name')
  expect(outputOf('title()')()).toBe('"Report"')

  await userEvent.fill(name, '  Final  ')
  await userEvent.keyboard('{Enter}')
  await expect.poll(outputOf('title()')).toBe('"Final"')
  await expect.element(error).not.toBeInTheDocument()
})

test('waitForState: retries until the save ends or the time runs out', async () => {
  const { screen } = mount(waitForState)
  const attempts = () => Number(outputOf('Attempts')())
  const result = () => screen.getByRole('status').elements().at(-1)!.textContent
  await expect.poll(result).toBe('Idle')

  await button('Wait for save').click()
  await expect.poll(result).toBe('Waiting')
  await expect.element(button('Time out')).toBeDisabled()
  await expect.poll(result, { timeout: 3000 }).toBe('Saved')
  expect(attempts()).toBeGreaterThan(1)

  await expect.element(button('Time out')).toBeEnabled()
  await button('Time out').click()
  await expect
    .poll(result, { timeout: 3000 })
    .toBe('Timed out waiting for save. Last error: Still saving')
  const last = attempts()
  expect(last).toBeGreaterThan(1)

  // The save ends after the timeout. No attempt may see it.
  await expect.element(button('Wait for save')).toBeEnabled()
  expect(attempts()).toBe(last)
  expect(result()).toContain('Timed out')

  await button('Wait for save').click()
  await expect.poll(result, { timeout: 3000 }).toBe('Saved')
})

test('reatomLoadingIndicator: a quick request shows nothing', async () => {
  mount(reatomLoadingIndicator)
  await expect.poll(outputOf('Indicator')).toBe('Hidden')
  const pending = recordOutput('Requests in progress')
  const indicator = recordOutput('Indicator')

  await button('Quick · 100 ms').click()
  await expect
    .poll(() => pending.map(({ text }) => text))
    .toEqual(['0', '1', '0'])
  // Longer than the delay before the indicator.
  await new Promise((resolve) => setTimeout(resolve, 500))
  expect(indicator).toHaveLength(1)
})

test('reatomLoadingIndicator: stays for the minimum time and joins the next request', async () => {
  mount(reatomLoadingIndicator)
  await expect.poll(outputOf('Indicator')).toBe('Hidden')
  const pending = recordOutput('Requests in progress')
  const indicator = recordOutput('Indicator')
  const texts = () => indicator.map(({ text }) => text)

  await button('Slow · 700 ms').click()
  await expect
    .poll(texts, { timeout: 3000 })
    .toEqual(['Hidden', 'Loading…', 'Hidden'])
  // React commits the two changes with different lag, so allow some of it.
  expect(indicator[2].at - indicator[1].at).toBeGreaterThan(700)
  expect(indicator[2].at).toBeGreaterThan(pending.at(-1)!.at + 200)

  await button('Slow · 700 ms').click()
  await expect.poll(outputOf('Indicator')).toBe('Loading…')
  await expect.poll(outputOf('Requests in progress')).toBe('0')
  expect(outputOf('Indicator')()).toBe('Loading…')
  await button('Slow · 700 ms').click()
  await expect
    .poll(texts, { timeout: 3000 })
    .toEqual(['Hidden', 'Loading…', 'Hidden', 'Loading…', 'Hidden'])
  expect(pending.at(-1)!.text).toBe('0')
  expect(indicator[4].at - indicator[3].at).toBeGreaterThan(900)
})

test('withUndoableCommit: undo makes no request, a failed request brings the mail back', async () => {
  const { screen } = mount(withUndoableCommit)
  const inbox = screen.getByRole('list', { name: 'Inbox' })
  const requests = screen.getByRole('list', { name: 'Requests' })
  const all = 'Invoice for MarchArchiveTeam lunchArchiveTicket to OsloArchive'
  await button('Archive Team lunch').click()
  await expect
    .element(inbox)
    .toHaveTextContent('Invoice for MarchArchiveTicket to OsloArchive')
  await button('Undo Team lunch').click()
  await expect.element(inbox).toHaveTextContent(all)
  await screen.getByRole('checkbox', { name: 'Server fails' }).click()
  await button('Archive Ticket to Oslo').click()
  await expect
    .element(inbox)
    .toHaveTextContent('Invoice for MarchArchiveTeam lunchArchive')
  // The undone step would have sent its request first.
  await expect
    .element(requests, { timeout: 6000 })
    .toHaveTextContent('Ticket to Oslo (failed)')
  await expect.element(inbox, { timeout: 3000 }).toHaveTextContent(all)
})

test('reatomActionQueue: an aborted step is skipped', async () => {
  const { screen } = mount(reatomActionQueue)
  await button('Add steps').click()
  await button('Abort Install packages').click()
  await expect
    .element(screen.getByRole('list', { name: 'Steps' }), { timeout: 6000 })
    .toHaveTextContent(
      'Write filescompleteAbortInstall packagesabortedAbortSend reportfailed: offlineAbortStart the appcompleteAbort',
    )
  await expect.element(button('Add steps')).toBeEnabled()
})

test('withDoubleCheck: a double click, Escape and the timeout do not delete', async () => {
  const { screen } = mount(withDoubleCheck)
  const list = screen.getByRole('list')
  const all = 'plan.pdfDeletephoto.jpgDeletenotes.txtDelete'
  const asking = 'plan.pdfAre you sure?photo.jpgDeletenotes.txtDelete'
  const remove = screen.getByRole('button', { name: /Delete|sure/ }).first()
  await remove.dblClick()
  await expect.element(list).toHaveTextContent(asking)
  await userEvent.keyboard('{Escape}')
  await expect.element(list).toHaveTextContent(all)
  await remove.click()
  await expect.element(list).toHaveTextContent(asking)
  await expect.element(list, { timeout: 4000 }).toHaveTextContent(all)
  await remove.click()
  await remove.click()
  await expect.element(list).toHaveTextContent('photo.jpgDeletenotes.txtDelete')
})

test('reatomRowsByKey keeps the focused note on refresh and moves it with its fruit', async () => {
  const { screen } = mount(reatomRowsByKey)
  const note = screen.getByRole('textbox', { name: 'Pear note' })
  await note.fill('ripe')
  const input = note.element()
  await expect.element(note).toHaveFocus()
  // Trigger a background refresh without moving focus to the button.
  button('Refresh stock')
    .element()
    .dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await expect.element(screen.getByText('Pear · 13')).toBeVisible()
  expect(document.activeElement).toBe(input)
  await button('Reverse').click()
  await expect.element(screen.getByRole('textbox').nth(1)).toHaveValue('ripe')
  expect(note.element()).toBe(input)
})
