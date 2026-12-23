import {
  _getFrame,
  atom,
  computed,
  context,
  isAction,
  isSkip,
  top,
  withCallHook,
  withChangeHook,
  withMiddleware,
  wrap,
  type AtomLike,
  type Frame,
} from '@reatom/core'
import type { DemoInstance } from './demo'

function display(value: unknown) {
  if (value === undefined) return ''
  if (value instanceof Promise) return 'promise'
  if (typeof value === 'function') return value.name || 'fn'
  if (value instanceof Error) return value.message
  try {
    const text = Array.isArray(value)
      ? '[' + value.map((entry) => JSON.stringify(entry)).join(', ') + ']'
      : (JSON.stringify(value) ?? String(value))
    return text.length > 90 ? text.slice(0, 89) + '…' : text
  } catch {
    return '…'
  }
}

interface Update {
  target: AtomLike
  cause: string
  value: string
  at: number
  id: number
}

export function record(instance: DemoInstance) {
  const { trace, time, source = [] } = instance
  const updates = atom<Update[]>([], 'demo.updates')
  // What happens before the first input is only the start of the demo.
  const hasInput = atom(false, 'demo.hasInput')
  const calls = new WeakMap<Frame, string>()
  const start = performance.now()
  const root = top().root
  const targets = new Set([
    ...trace,
    ...source.map((s) => s.target),
    ...(time?.with ?? []),
    ...(time?.without ?? []),
  ])

  // Hooks observe actual evaluations. Subscribing to the targets would keep
  // otherwise disconnected computations (such as history) alive.
  for (const target of targets) {
    // The dependencies of the last evaluation, also of one before the recording.
    let previous = _getFrame(target, root)?.pubs.slice(1) ?? []
    function log(value: unknown) {
      const frame = top()
      if (frame.root !== root) return
      const [caller, ...dependencies] = frame.pubs
      const changed = dependencies.filter((dep) => {
        const last = previous.find((pub) => pub?.atom === dep?.atom)
        return !last || !Object.is(last.state, dep?.state)
      })
      previous = dependencies
      const causes = caller && caller.atom !== context ? [caller] : changed
      const call = calls.get(frame)
      const chain = causes
        .filter((pub) => !isSkip(pub.atom))
        .map((pub) => {
          const call = calls.get(pub)
          if (call) return call
          if (!isAction(pub.atom)) return pub.atom.name
          const args: unknown[] = pub.state.at(-1)?.params ?? []
          return pub.atom.name + '(' + args.map(display).join(', ') + ')'
        })
      chain.push(call ?? target.name)
      const cause = chain.join(' → ')
      if (!hasInput()) return
      const at = performance.now() - start
      updates.set((list) => [
        ...list.slice(-99),
        {
          target,
          cause,
          value: display(value),
          at,
          id: (list.at(-1)?.id ?? 0) + 1,
        },
      ])
    }
    if (isAction(target)) target.extend(withCallHook(log))
    else target.extend(withChangeHook(log))
    target.extend(
      withMiddleware(() => (next, ...params) => {
        const frame = top()
        if (frame.root === root && (params.length || isAction(target))) {
          const method = isAction(target) ? '' : '.set'
          calls.set(
            frame,
            `${target.name}${method}(${params.map(display).join(', ')})`,
          )
        }
        return next(...params)
      }),
    )
  }
  const recent = computed(
    () =>
      updates()
        .filter((u) => trace.includes(u.target))
        .slice(-4),
    'demo.recent',
  )
  return { begin: wrap(() => void hasInput.set(true)), updates, recent }
}
