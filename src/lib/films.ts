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
  loading: {
    title: 'reatomLoadingIndicator',
    headline: 'reatomLoadingIndicator — no spinner flash on fast requests',
    seconds: 18,
    description:
      'A mail app flashes a spinner each time a mail loads fast. reatomLoadingIndicator hides it for fast requests and shows one steady spinner for a slow one.',
  },
  agent: {
    title: 'withMCP',
    headline: 'withMCP — let a browser agent call your action',
    seconds: 18,
    description:
      'A banner moves the page, and a browser agent clicks the wrong button and buys coffee. With withMCP the agent calls the action of the app and buys tea. WebMCP is a draft browser API.',
  },
  tweakpane: {
    title: 'tweakpane',
    headline: 'tweakpane — change an atom with a slider while the app runs',
    seconds: 20,
    description:
      'A developer edits, saves and reloads a game to find the correct jump height. The tweakpane integration puts the atom on a slider and changes the jump live.',
  },
  copy: {
    title: 'reatomClipboard',
    headline: 'reatomClipboard — show when the browser refuses a copy',
    seconds: 20,
    description:
      'A button says "Copied", but the browser refused the copy, and a friend gets an old private note. With reatomClipboard the button says "Not copied", so the user copies the address by hand.',
  },
  errors: {
    title: 'withFormErrorDisplay',
    headline: 'withFormErrorDisplay — show each form error in one place',
    seconds: 20.5,
    description:
      'A booking form shows the same error two times and keeps it after the name is typed. withFormErrorDisplay keeps the error at its field and leaves the alert for a lost connection.',
  },
  autosave: {
    title: 'withFormAutoSubmit',
    headline: 'withFormAutoSubmit — save a form without a Save button',
    seconds: 20,
    description:
      'A passenger types "No nuts", closes the page without Save and gets a meal with nuts. withFormAutoSubmit sends the note half a second after the typing stops.',
  },
  queue: {
    title: 'reatomActionQueue',
    headline: 'reatomActionQueue — play voice messages one by one',
    seconds: 20.5,
    description:
      'Three voice messages in a family chat play at the same time, and nobody understands them. reatomActionQueue plays them one by one.',
  },
  send: {
    title: 'withUndoableCommit',
    headline: 'withUndoableCommit — undo a mail before it is sent',
    seconds: 23,
    description:
      'A private mail goes to the whole team, and Undo comes too late. withUndoableCommit waits three seconds before it sends the mail, so Undo stops it in time.',
  },
  confirm: {
    title: 'withDoubleCheck',
    headline: 'withDoubleCheck — ask before a tap cancels an order',
    seconds: 24,
    description:
      'A cat steps on Cancel, and the pizza does not come. With withDoubleCheck the first tap only asks, and the question goes away after five seconds without an answer.',
  },
  follow: {
    title: 'reatomStickToBottom',
    headline: 'reatomStickToBottom — keep the chat in place while you read',
    seconds: 22.5,
    description:
      'New messages pull a party chat down, away from the door code. reatomStickToBottom keeps the chat in place while the guest reads, and a button goes to the new messages.',
  },
}

export type Film = keyof typeof films
