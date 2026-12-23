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
   * Creates the atoms and the views. The site calls it once for each place that
   * shows the demo, inside the context of that place.
   */
  setup: () => DemoInstance
  /** The part of this file that shows how to use the item, as code. */
  usage: string
}

export interface DemoInstance {
  /** The controls and the state, 320 px wide or more. */
  View: ComponentType
  /**
   * One row for the index: one or two controls and the value, at most 44 px
   * high. Leave it out when the item cannot be shown so small.
   */
  Row?: ComponentType
  /** Atoms and actions whose updates the page lists, with their cause. */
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
