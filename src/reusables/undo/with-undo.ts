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

interface History<State> {
  past: State[]
  future: State[]
  /** The time of the last edit, or null when the next edit starts a new step. */
  editedAt: number | null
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
    const empty: History<State> = { past: [], future: [], editedAt: null }
    const history = atom(empty, `${name}._history`)

    const record = action((before: State, after: State): void => {
      const { past, editedAt } = history()
      const now = Date.now()
      // Reatom keeps the calls of an action until the end of the tick.
      const isSameTick = getCalls(record).length > 0
      const isSameStep =
        editedAt !== null && (isSameTick || now - editedAt < groupMs)
      const steps = isSameStep ? past : [...past, before].slice(-limit)

      history.set(
        Object.is(steps.at(-1), after)
          ? // The step ended where it began.
            { past: steps.slice(0, -1), future: [], editedAt: null }
          : { past: steps, future: [], editedAt: now },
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
    // replaces that record.
    const undo = action((): State => {
      const { past, future } = history()
      if (past.length === 0) return target()
      const current = target()
      const state = target.set(() => past.at(-1))
      history.set({
        past: past.slice(0, -1),
        future: [current, ...future],
        editedAt: null,
      })
      return state
    }, `${name}.undo`)

    const redo = action((): State => {
      const { past, future } = history()
      if (future.length === 0) return target()
      const current = target()
      const state = target.set(() => future[0])
      history.set({
        past: [...past, current],
        future: future.slice(1),
        editedAt: null,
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
