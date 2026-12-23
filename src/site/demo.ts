import type { AtomLike } from '@reatom/core'
import type { ComponentType } from 'react'

/**
 * A live demo of one item. The file is `<item>.demo.tsx`, next to the source,
 * with the demo as its default export.
 *
 * The item page runs it with the real item code in its own Reatom context.
 */
export interface Demo {
  /** One instruction: what to press and what to look at. At most 90 characters. */
  hint: string
  /**
   * Creates the atoms and the view. The page calls it once, in the context of
   * the demo.
   */
  setup: () => DemoInstance
  /** The part of this file that shows how to use the item, as code. */
  usage: string
}

export interface DemoInstance {
  /** The controls and the state, 320 px wide or more. */
  View: ComponentType
  /**
   * Atoms and actions whose updates the page lists, with their cause, from the
   * first input of the visitor on.
   */
  trace: AtomLike[]
  /**
   * Joins a line of the item source to the atom that it computes. `text` must
   * be in the source exactly once. The site build fails when it is not.
   */
  source?: Array<{ text: string; target: AtomLike }>
  /**
   * For items where time is the point: one lane for each target in the time
   * diagram. `without` is the same input without the item.
   */
  time?: { with: AtomLike[]; without?: AtomLike[] }
}

export const defineDemo = (demo: Demo): Demo => demo
