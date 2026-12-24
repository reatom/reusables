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
  scroll: {
    title: 'withFormScrollToError',
    headline: 'withFormScrollToError — show the field that stopped the submit',
    seconds: 20,
    description:
      'The Pay button of a long form seems to do nothing, because the empty field is off the screen. withFormScrollToError scrolls to that field and focuses it.',
  },
  refetch: {
    title: 'withRefetchOn',
    headline: 'withRefetchOn — load data again when you return to the tab',
    seconds: 20,
    description:
      'Two people share a shopping list and both buy milk, because one tab shows an old list. withRefetchOn loads the list again when the tab gets the focus.',
  },
  timer: {
    title: 'reatomTimer',
    headline: 'reatomTimer — keep the right time after the laptop sleeps',
    seconds: 20,
    description:
      'A tea timer that counts ticks stops while the laptop sleeps for three minutes. reatomTimer reads the clock and shows the time that is left.',
  },
}

export type Film = keyof typeof films
