export const films = {
  intro: {
    title: 'Reatom Reusables',
    headline: 'Common Reatom tasks, already solved',
    seconds: 35,
    description:
      'A trip planner uses withUndo to restore a deleted task, withDebounce to send one search request, and withFormUnsavedWarning to protect an unsent message.',
  },
  undo: {
    title: 'withUndo',
    headline: 'withUndo — undo a whole brush stroke in one step',
    seconds: 18,
    description:
      'A drawing app uses withUndo to restore a cleared drawing. It groups changes during a drag into one undo step.',
  },
  debounce: {
    title: 'withDebounce',
    headline: 'withDebounce — save once when typing stops',
    seconds: 19.5,
    description:
      'An older save overwrites a newer edit. The app uses withDebounce to wait until typing stops and send one save.',
  },
}

export type Film = keyof typeof films
