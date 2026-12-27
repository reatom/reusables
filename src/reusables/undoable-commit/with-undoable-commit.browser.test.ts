import { abortVar, action, noop, sleep, withAsync, wrap } from '@reatom/core'
import { describe, expect, test } from 'test'

import {
  withUndoableCommit,
  type UndoableCommitOptions,
} from './with-undoable-commit'

/** Whether the browser would ask before the tab closes. */
const asksOnClose = () =>
  !window.dispatchEvent(new Event('beforeunload', { cancelable: true }))

const reatomSave = (options?: UndoableCommitOptions) => {
  const request = Promise.withResolvers<void>()
  const save = action((_id: string) => wrap(request.promise), 'save').extend(
    withAsync(),
    withUndoableCommit(options),
  )
  return { request, save }
}

const tick = () => wrap(sleep())

describe('withUndoableCommit on tab close', () => {
  test('asks while a step waits, until the undo', async () => {
    const { save } = reatomSave()
    expect(asksOnClose()).toBe(false)

    save.stage('a')
    save.stage('b')
    await tick()
    expect(asksOnClose()).toBe(true)
    save.undo()
    await tick()
    expect(asksOnClose()).toBe(true)
    save.undo()
    await tick()
    expect(asksOnClose()).toBe(false)
  })

  test('asks until the request has ended, also with an error', async () => {
    const { request, save } = reatomSave()

    save.stage('a')
    save.commit()
    await tick()
    expect(asksOnClose()).toBe(true)
    request.reject(new Error('offline'))
    await wrap(request.promise.catch(noop))
    await tick()
    expect(asksOnClose()).toBe(false)

    save.stage('b')
    await tick()
    expect(asksOnClose()).toBe(true)
    save.undo()
    await tick()
  })

  test('asks also when the page that staged the step is left', async () => {
    const { save } = reatomSave()
    const page = action(() => {
      const controller = abortVar.set()
      save.stage('a')
      return controller
    }, 'page')

    const controller = page()
    await tick()
    controller.abort('left')
    await tick()
    expect(asksOnClose()).toBe(true)
    save.undo()
    await tick()
    expect(asksOnClose()).toBe(false)
  })

  test('warnOnClose: false does not ask', async () => {
    const { save } = reatomSave({ warnOnClose: false })

    save.stage('a')
    await tick()
    expect(asksOnClose()).toBe(false)
    save.undo()
  })
})
