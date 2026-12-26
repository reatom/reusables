import {
  abortVar,
  action,
  atom,
  bind,
  computed,
  isAbort,
  MAX_SAFE_TIMEOUT,
  onEvent,
  ReatomAbortController,
  sleep,
  withChangeHook,
  wrap,
  type Action,
  type AsyncExt,
  type Atom,
  type Computed,
  type Ext,
} from '@reatom/core'

/** Options for {@link withUndoableCommit}. */
export interface UndoableCommitOptions {
  /** How long a step waits for an undo, in ms. `Infinity` waits for `commit`. */
  delayMs?: number
  /** Ask before the tab closes while a step is not saved yet. */
  warnOnClose?: boolean
}

/** One call that the user has made and the server has not confirmed. */
export interface UndoableStep<Params extends any[]> {
  id: number
  /** The params for the action. */
  params: Params
  /** The action was called. The step cannot be undone. */
  isSent: boolean
}

/** Extension interface for withUndoableCommit. */
export interface UndoableCommitExt<Params extends any[]> {
  /** Adds a step. The action is called after `delayMs` without an undo. */
  stage: Action<Params, UndoableStep<Params>>
  /**
   * Drops a step that waits, the newest one without an `id`. Returns `false`
   * when there is nothing to undo.
   */
  undo: Action<[id?: number], boolean>
  /** Calls the action now for one step, or for all that wait without an `id`. */
  commit: Action<[id?: number], void>
  /** The steps that wait or run, oldest first. Show their result already. */
  staged: Computed<Array<UndoableStep<Params>>>
  /** The steps that can be undone, oldest first. */
  waiting: Computed<Array<UndoableStep<Params>>>
}

/**
 * Extension for an async action: `stage` shows the result at once and calls the
 * action later, so an undo needs no request. Needs `withAsync` before it.
 *
 * @example
 *   const archive = action(async (id: string) => {
 *     await wrap(api.archive(id))
 *     mails.set((list) => list.filter((mail) => mail.id !== id))
 *   }, 'archive').extend(withAsync(), withUndoableCommit())
 *
 *   const inbox = computed(() => {
 *     const hidden = archive.staged().map(({ params: [id] }) => id)
 *     return mails().filter((mail) => !hidden.includes(mail.id))
 *   }, 'inbox')
 *
 *   archive.stage('mail-1') // gone from the inbox, no request
 *   archive.undo() // back in the inbox, still no request
 */
export const withUndoableCommit =
  <Params extends any[], Payload>({
    delayMs = 5000,
    warnOnClose = true,
  }: UndoableCommitOptions = {}): Ext<
    Action<Params, Promise<Payload>> & AsyncExt<Params, Payload>,
    UndoableCommitExt<Params>
  > =>
  (target) => {
    const { name } = target
    const lastId = atom(0, `${name}._lastStepId`)
    const closeWarning = atom<null | ReatomAbortController>(
      null,
      `${name}._closeWarning`,
    )
    const steps = atom<Array<UndoableStep<Params>>>([], `${name}._steps`)

    // A page with a `beforeunload` listener can miss the back/forward cache, so
    // the listener exists only while there is something to lose.
    if (warnOnClose) {
      steps.extend(
        withChangeHook(({ length }) => {
          const warning = closeWarning()
          if (length === 0) {
            warning?.abort('saved')
            closeWarning.set(null)
          } else if (!warning && typeof document !== 'undefined') {
            const controller = new ReatomAbortController(`${name}.warn`)
            closeWarning.set(controller)
            abortVar.run(controller, () => {
              onEvent(window, 'beforeunload', (event) => event.preventDefault())
            })
          }
        }),
      )
    }

    const staged = computed(() => steps(), `${name}.staged`)
    const waiting = computed(
      () => steps().filter((step) => !step.isSent),
      `${name}.waiting`,
    )

    const drop = (id: number) =>
      steps.set((list) => list.filter((step) => step.id !== id))

    // `spawn` here and in `stage`: when the page that staged the step is left,
    // its frame is aborted, and the step must still be saved.
    const send = ({ id, params }: UndoableStep<Params>) => {
      steps.set((list) =>
        list.map((step) => (step.id === id ? { ...step, isSent: true } : step)),
      )
      void abortVar.spawn(() => {
        const settle = bind(() => drop(id))
        try {
          target(...params).then(settle, settle)
        } catch (error) {
          settle()
          // Nobody can catch it here, so it ends like a rejected promise.
          // `onReject` counts one pending call down, so count it up first.
          if (!isAbort(error)) {
            const pending = target.pending as Atom<number>
            pending.set((count) => count + 1)
            target.onReject(error, params)
          }
        }
      })
    }

    const stage = action((...params: Params) => {
      const id = lastId.set((last) => last + 1)
      const step = { id, params, isSent: false }
      steps.set((list) => [...list, step])
      if (delayMs !== Infinity) {
        void abortVar.spawn(async () => {
          await wrap(sleep(Math.min(delayMs, MAX_SAFE_TIMEOUT)))
          commit(id)
        })
      }
      return step
    }, `${name}.stage`)

    const undo = action((id = waiting().at(-1)?.id) => {
      const step = waiting().find((step) => step.id === id)
      if (step) drop(step.id)
      return step !== undefined
    }, `${name}.undo`)

    const commit = action((id?: number) => {
      for (const step of waiting())
        // `includes`: the action of a step can undo or commit the next ones.
        if ((id === undefined || step.id === id) && waiting().includes(step))
          send(step)
    }, `${name}.commit`)

    return { stage, undo, commit, staged, waiting }
  }
