import {
  abortVar,
  action,
  atom,
  computed,
  sleep,
  withAsync,
  withMiddleware,
  wrap,
} from '@reatom/core'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  subscribe,
  test,
  vi,
} from 'test'

import {
  withUndoableCommit,
  type UndoableCommitOptions,
} from './with-undoable-commit'

const wait = (ms: number) => wrap(vi.advanceTimersByTimeAsync(ms))

/** An inbox of three mails and a server that needs 50 ms. */
const reatomInbox = (options?: UndoableCommitOptions) => {
  const requests: string[] = []
  const failing = new Set<string>()
  const mails = atom(['a', 'b', 'c'], 'mails')
  const archive = action(async (id: string) => {
    requests.push(id)
    await wrap(sleep(50))
    if (failing.has(id)) throw new Error(`no ${id}`)
    mails.set((list) => list.filter((mail) => mail !== id))
  }, 'archive').extend(
    withAsync(),
    withUndoableCommit({ delayMs: 1000, ...options }),
  )
  const inbox = computed(() => {
    const hidden = archive.staged().map(({ params: [id] }) => id)
    return mails()
      .filter((mail) => !hidden.includes(mail))
      .join('')
  }, 'inbox')
  return { archive, failing, inbox, mails, requests }
}

describe('withUndoableCommit', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  test('shows the change at once and calls the action after the delay', async () => {
    const { archive, inbox, requests } = reatomInbox()
    const shown = subscribe(inbox)

    const step = archive.stage('a')
    expect(step).toEqual({ id: 1, params: ['a'], isSent: false })
    expect(inbox()).toBe('bc')
    await wait(999)
    expect(requests).toEqual([])

    await wait(1)
    expect(requests).toEqual(['a'])
    await wait(1000)
    expect(archive.staged()).toEqual([])
    // The mail does not come back for a moment between the request and the data.
    expect(shown.mock.calls).toEqual([['abc'], ['bc']])
  })

  test('undo makes no request', async () => {
    const { archive, inbox, requests } = reatomInbox()

    archive.stage('a')
    await wait(500)
    expect(archive.undo()).toBe(true)
    expect(inbox()).toBe('abc')
    await wait(5000)
    expect(requests).toEqual([])
  })

  test('undo takes the newest step first', () => {
    const { archive, inbox } = reatomInbox()

    archive.stage('a')
    archive.stage('b')
    archive.undo()
    expect(inbox()).toBe('bc')
    archive.undo()
    expect(inbox()).toBe('abc')
    expect(archive.undo()).toBe(false)
  })

  test('undo of an older step leaves the newer one', async () => {
    const { archive, inbox, requests } = reatomInbox()

    const { id } = archive.stage('a')
    archive.stage('b')
    expect(archive.undo(id)).toBe(true)
    expect(inbox()).toBe('ac')
    await wait(1000)
    expect(requests).toEqual(['b'])
  })

  test('undo works also after the data was loaded again', () => {
    const { archive, inbox, mails } = reatomInbox()

    archive.stage('a')
    mails.set(['a', 'b', 'c', 'd'])
    expect(inbox()).toBe('bcd')
    archive.undo()
    expect(inbox()).toBe('abcd')
  })

  test('a sent step cannot be undone', async () => {
    const { archive, inbox } = reatomInbox()

    const { id } = archive.stage('a')
    await wait(1000)
    expect(archive.staged()).toEqual([{ id, params: ['a'], isSent: true }])
    expect(archive.waiting()).toEqual([])
    expect(archive.undo(id)).toBe(false)
    expect(archive.undo()).toBe(false)
    expect(inbox()).toBe('bc')
  })

  test('a failed request brings the item back', async () => {
    const { archive, failing, inbox } = reatomInbox()
    failing.add('a')

    archive.stage('a')
    archive.stage('b')
    await wait(1050)
    expect(inbox()).toBe('ac')
    expect(archive.staged()).toEqual([])
  })

  test('error has the reason', async () => {
    const { archive, failing } = reatomInbox()
    failing.add('a')

    archive.stage('a')
    await wait(1050)
    expect(archive.error()?.message).toBe('no a')
    expect(archive.pending()).toBe(0)
  })

  test('commit calls the action at once and only one time', async () => {
    const { archive, requests } = reatomInbox()

    const { id } = archive.stage('a')
    archive.stage('b')
    archive.commit(id)
    expect(requests).toEqual(['a'])
    archive.commit()
    expect(requests).toEqual(['a', 'b'])
    archive.commit()
    await wait(5000)
    expect(requests).toEqual(['a', 'b'])
  })

  test('commit skips a step that the action before it undid or sent', async () => {
    const requests: string[] = []
    const save = action(async (id: string) => {
      requests.push(id)
      if (id === 'a') {
        save.undo(2)
        save.commit(3)
      }
    }, 'save').extend(withAsync(), withUndoableCommit())

    save.stage('a')
    save.stage('b')
    save.stage('c')
    save.commit()
    expect(requests).toEqual(['a', 'c'])
  })

  test('Infinity waits for a commit', async () => {
    const { archive, requests } = reatomInbox({ delayMs: Infinity })

    archive.stage('a')
    await wait(2 ** 31)
    expect(requests).toEqual([])
    archive.commit()
    expect(requests).toEqual(['a'])
  })

  test('saves also when the page that staged it is left', async () => {
    const { archive, inbox, mails } = reatomInbox()
    const page = action(() => {
      const controller = abortVar.set()
      archive.stage('a')
      controller.abort('left')
    }, 'page')

    page()
    await wait(1050)
    expect(mails()).toEqual(['b', 'c'])
    expect(inbox()).toBe('bc')
  })

  test('an error before the promise ends the step', async () => {
    const archive = action(async (_id: string) => {}, 'archive').extend(
      withMiddleware(() => () => {
        throw new Error('blocked')
      }),
      withAsync(),
      withUndoableCommit(),
    )

    archive.stage('a')
    archive.commit()
    expect(archive.staged()).toEqual([])
    expect(archive.error()?.message).toBe('blocked')
    expect(archive.pending()).toBe(0)
  })

  test('a direct call is not a step', async () => {
    const { archive, inbox, requests } = reatomInbox()

    void archive('a')
    expect(requests).toEqual(['a'])
    expect(archive.staged()).toEqual([])
    expect(inbox()).toBe('abc')
    await wait(50)
    expect(inbox()).toBe('bc')
  })
})
