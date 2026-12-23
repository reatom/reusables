import {
  action,
  atom,
  computed,
  getCalls,
  top,
  withMiddleware,
  type Action,
  type Atom,
  type AtomState,
  type Computed,
  type Ext,
} from '@reatom/core'

/** Options for {@link withUndo}. */
export interface UndoOptions {
  /** How many steps to keep. The oldest step is dropped first. */
  limit?: number
  /** An edit that comes sooner than this after the last one joins its step. */
  groupMs?: number
}

/** Extension interface for withUndo. */
export interface UndoExt<State> {
  /** Goes one step back. Does nothing without a step. */
  undo: Action<[], State>
  /** Goes one step forward again. Does nothing without a step. */
  redo: Action<[], State>
  canUndo: Computed<boolean>
  canRedo: Computed<boolean>
  /** Forgets all steps and keeps the current value. */
  clearHistory: Action<[], void>
}

interface Steps<State> {
  past: State[]
  future: State[]
}

interface History<State> extends Steps<State> {
  /** The step that edits can still join, or null after an undo or a redo. */
  open: null | { before: Steps<State>; editedAt: number }
}

/**
 * Atom extension that adds undo and redo.
 *
 * One step is all the changes of one tick, so an action that calls `set` three
 * times is one step. With `groupMs` the edits that follow each other faster
 * than that are one step too.
 *
 * @example
 *   const text = atom('', 'text').extend(withUndo({ groupMs: 500 }))
 *   text.set('Hello')
 *   text.undo() // ''
 *   text.redo() // 'Hello'
 */
export const withUndo =
  <Target extends Atom>({ limit = 100, groupMs = 0 }: UndoOptions = {}): Ext<
    Target,
    UndoExt<AtomState<Target>>
  > =>
  (target) => {
    type State = AtomState<Target>

    const { name } = target
    const empty: History<State> = { past: [], future: [], open: null }
    const history = atom(empty, `${name}._history`)

    const record = action((before: State, after: State): void => {
      const { past, future, open } = history()
      const editedAt = Date.now()
      // Reatom keeps the calls of an action until the end of the tick.
      const isSameTick = getCalls(record).length > 0
      const isSameStep =
        open !== null && (isSameTick || editedAt - open.editedAt < groupMs)
      const steps = isSameStep ? past : [...past, before].slice(-limit)
      const stepsBefore = isSameStep ? open.before : { past, future }

      history.set(
        Object.is(steps.at(-1), after)
          ? // The step ended where it began, so it never was.
            { ...stepsBefore, open: null }
          : {
              past: steps,
              future: [],
              open: { before: stepsBefore, editedAt },
            },
      )
    }, `${name}._record`)

    target.extend(
      withMiddleware(
        () =>
          (next, ...params) => {
            if (params.length === 0) return next()
            let before: State
            try {
              before = target()
            } catch {
              // The last `set` failed. The frame still has the value before it.
              before = top().state
            }
            const after = next(...params)
            if (!Object.is(before, after)) record(before, after)
            return after
          },
        'read',
      ),
    )

    // `target.set` records an edit here too. The `history.set` after it
    // replaces that record. The updater gets the value also after a failed `set`,
    // when a read throws.
    const undo = action((): State => {
      const { past, future } = history()
      if (past.length === 0) return target()
      let current!: State
      const state = target.set((value: State) => {
        current = value
        return past.at(-1)
      })
      history.set({
        past: past.slice(0, -1),
        future: [current, ...future],
        open: null,
      })
      return state
    }, `${name}.undo`)

    const redo = action((): State => {
      const { past, future } = history()
      if (future.length === 0) return target()
      let current!: State
      const state = target.set((value: State) => {
        current = value
        return future[0]
      })
      history.set({
        past: [...past, current],
        future: future.slice(1),
        open: null,
      })
      return state
    }, `${name}.redo`)

    return {
      undo,
      redo,
      canUndo: computed(() => history().past.length > 0, `${name}.canUndo`),
      canRedo: computed(() => history().future.length > 0, `${name}.canRedo`),
      clearHistory: action(() => {
        history.set(empty)
      }, `${name}.clearHistory`),
    }
  }
