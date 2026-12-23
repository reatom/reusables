import { atom, computed, withAsyncData, wrap } from '@reatom/core'

import { withRefetchOn, type RefetchSource } from './with-refetch-on'

// --- Refetch when the user comes back to the tab after a while ---

const onReturnAfter =
  (awayMs: number): RefetchSource =>
  (refetch) => {
    let hiddenAt: number | null = null
    const onChange = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt = Date.now()
      } else if (hiddenAt !== null && Date.now() - hiddenAt >= awayMs) {
        refetch()
      }
    }
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }

const todos = computed(async () => {
  const response = await wrap(fetch('/api/todos'))
  return (await wrap(response.json())) as Array<{ id: string; title: string }>
}, 'todos').extend(
  withAsyncData({ initState: [] }),
  withRefetchOn([onReturnAfter(30_000)]),
)

// --- A WebSocket message and a return to the tab, collapsed into one refetch ---

const socket = new WebSocket('wss://example.com/updates')

// A burst of messages costs one request, 300 ms after the last one.
const onTodosChanged: RefetchSource = (refetch) => {
  const onMessage = (event: MessageEvent<string>) => {
    if (event.data === 'todos.changed') refetch(300)
  }
  socket.addEventListener('message', onMessage)
  return () => socket.removeEventListener('message', onMessage)
}

const sharedTodos = computed(async () => {
  const response = await wrap(fetch('/api/shared-todos'))
  return (await wrap(response.json())) as Array<{ id: string; title: string }>
}, 'sharedTodos').extend(
  withAsyncData({ initState: [] }),
  withRefetchOn([onTodosChanged, onReturnAfter(30_000)]),
)

// --- A target without `retry`: bump a version that resources read ---

const todosVersion = atom(0, 'todosVersion')
todosVersion.extend(
  withRefetchOn([onTodosChanged], {
    refetch: () => todosVersion.set((version) => version + 1),
  }),
)

const todoCount = computed(async () => {
  todosVersion()
  const response = await wrap(fetch('/api/todos/count'))
  return (await wrap(response.json())) as number
}, 'todoCount').extend(withAsyncData({ initState: 0 }))

export { sharedTodos, todoCount, todos }
