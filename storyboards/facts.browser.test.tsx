import { action, atom, context, withAsync, wrap } from '@reatom/core'
import { reatomComponent, reatomContext } from '@reatom/react'
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, onTestFinished, test } from 'vitest'
import { userEvent } from 'vitest/browser'

import { reatomActionQueue } from '../action-queue/reatom-action-queue'
import { withDoubleCheck } from '../double-check/with-double-check'
import { reatomStickToBottom } from '../stick-to-bottom/reatom-stick-to-bottom'
import { withUndoableCommit } from '../undoable-commit/with-undoable-commit'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const mount = async (node: React.ReactNode) => {
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  root.render(
    <reatomContext.Provider value={context.start()}>
      {node}
    </reatomContext.Provider>,
  )
  onTestFinished(() => {
    root.unmount()
    host.remove()
  })
  await sleep(100)
  return host
}
const button = (host: Element, text: string) =>
  [...host.querySelectorAll('button')].find((b) => b.textContent === text)!

// ---- 1. send ----
test('send: fault, an undo after the request cannot take the mail back', async () => {
  const inbox: string[] = []
  const postMail = async (text: string, to: string) => {
    await sleep(50)
    inbox.push(`${to}: ${text}`)
  }
  const request = new AbortController()
  await postMail('Love you', 'Team')
  await sleep(500)
  request.abort()
  expect(inbox).toEqual(['Team: Love you'])
})
test('send: fix, undo and no request', async () => {
  const inbox: string[] = []
  const postMail = async (text: string, to: string) => {
    inbox.push(`${to}: ${text}`)
  }
  await context.start(async () => {
    const send = action(postMail, 'send')
      .extend(withAsync(), withUndoableCommit({ delayMs: 3000 }))
    send.stage('Love you', 'Team')
    expect(send.waiting().length).toBe(1)
    await wrap(sleep(1750))
    send.undo()
    await wrap(sleep(2000))
    expect(inbox).toEqual([])
    send.stage('Love you', 'Mia')
    await wrap(sleep(2800))
    expect(inbox).toEqual([])
    await wrap(sleep(400))
    expect(inbox).toEqual(['Mia: Love you'])
  })
})

// ---- 2. queue: real <audio> elements ----
const wav = (seconds = 0.6) => {
  const n = 8000 * seconds
  const v = new DataView(new ArrayBuffer(44 + n))
  const s = (o: number, t: string) =>
    [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
  s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt ')
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true)
  v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data')
  v.setUint32(40, n, true)
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128 + 40 * Math.sin(i / 3))
  return URL.createObjectURL(new Blob([v.buffer], { type: 'audio/wav' }))
}
const player = () => {
  const log = { now: 0, most: 0, order: [] as string[] }
  const play = (voice: { from: string; url: string }, signal?: AbortSignal) =>
    new Promise<void>((resolve, reject) => {
      const audio = new Audio(voice.url)
      const end = () => { log.now--; resolve() }
      audio.onplaying = () => {
        log.order.push(voice.from)
        log.most = Math.max(log.most, ++log.now)
      }
      audio.onended = end
      signal?.addEventListener('abort', () => { audio.pause(); end() })
      audio.play().catch(reject)
    })
  return { log, play }
}
const voicesOf = (seconds?: number) => ['Mia', 'Leo', 'Ana'].map((from) => ({ from, url: wav(seconds) }))

test('queue: fault, three voices at once', async () => {
  const { log, play } = player()
  const host = await mount(
    voicesOf(4).map((v) => <button key={v.from} onClick={() => void play(v)}>{v.from}</button>),
  )
  for (const name of ['Mia', 'Leo', 'Ana']) await userEvent.click(button(host, name))
  await sleep(1500)
  console.log('fault: at once', log.most)
  expect(log.most).toBe(3)
})
test('queue: fix, one voice at a time, a pending one can be skipped', async () => {
  const { log, play } = player()
  const queue = reatomActionQueue('queue')
  const listen = (voice: { from: string; url: string }) =>
    queue.add(voice.from, (signal) => play(voice, signal))
  const frame = context.start()
  const list = voicesOf()
  frame.run(() => list.forEach(listen))
  await sleep(2800)
  expect(log).toMatchObject({ most: 1, order: ['Mia', 'Leo', 'Ana'], now: 0 })
  log.order.length = 0
  frame.run(() => { list.forEach(listen); queue.jobs()[4]!.abort() })
  await sleep(2000)
  expect(log).toMatchObject({ most: 1, order: ['Mia', 'Ana'] })
})

// ---- 3. confirm ----
const orders = ['Pizza', 'Soup']
test('confirm: fault, one tap cancels', async () => {
  const App = () => {
    const [list, set] = useState(orders)
    return list.map((id) => (
      <p key={id}>{id}<button onClick={() => set((l) => l.filter((x) => x !== id))}>Cancel</button></p>
    ))
  }
  const host = await mount(<App />)
  await userEvent.click(host.querySelector('button')!)
  await sleep(100)
  expect(host.textContent).toBe('SoupCancel')
})
test('confirm: fix, one tap asks and the question goes away', async () => {
  const list = atom(orders, 'list')
  const remove = (id: string) => void list.set((l) => l.filter((x) => x !== id))
  const cancel = action(remove).extend(withDoubleCheck())
  const App = reatomComponent(() => (
    <>{list().map((id) => (
      <p key={id}>{id}
        <button onClick={wrap(() => cancel.press(id))}>
          {cancel.asking()?.[0] === id ? 'Sure?' : 'Cancel'}
        </button></p>
    ))}</>
  ), 'App')
  const host = await mount(<App />)
  await userEvent.click(host.querySelectorAll('button')[0]!)
  await sleep(100)
  expect(host.textContent).toBe('PizzaSure?SoupCancel')
  await sleep(5100)
  expect(host.textContent).toBe('PizzaCancelSoupCancel')
  await userEvent.click(host.querySelectorAll('button')[1]!)
  await sleep(700)
  await userEvent.click(host.querySelectorAll('button')[1]!)
  await sleep(100)
  expect(host.textContent).toBe('PizzaCancel')
})

// ---- 4. follow ----
const row = (text: string) => <li key={text} style={{ height: 40 }}>{text}</li>
const box = { height: 200, overflow: 'auto', margin: 0 } as const
const first = Array.from({ length: 12 }, (_, i) => `m${i}`)
test('follow: fault, each new message pulls the reader down', async () => {
  let push = (_: string) => {}
  const App = () => {
    const [list, set] = useState(first)
    const ref = useRef<HTMLUListElement>(null)
    push = (t) => set((l) => [...l, t])
    useEffect(() => { ref.current!.scrollTop = ref.current!.scrollHeight }, [list])
    return <ul ref={ref} style={box}>{list.map(row)}</ul>
  }
  const ul = (await mount(<App />)).querySelector('ul')!
  ul.scrollTop = 40
  await sleep(100)
  push('new')
  await sleep(100)
  expect(ul.scrollHeight - ul.clientHeight - ul.scrollTop).toBe(0)
})
test('follow: fix, stays while reading and goes back to the end', async () => {
  const messages = atom(first, 'messages')
  const Down = ({ go }: { go: () => void }) => <button onClick={() => go()}>Down</button>
  const chat = reatomStickToBottom('chat')
  let push = (_: string) => {}
  const App = reatomComponent(() => {
    push = wrap((t: string) => void messages.set((l) => [...l, t]))
    return (
      <>
        <ul ref={chat.ref} style={box}>{messages().map(row)}</ul>
        {chat.isFollowing() || <Down go={wrap(chat.scrollToEnd)} />}
      </>
    )
  }, 'App')
  const host = await mount(<App />)
  const ul = host.querySelector('ul')!
  const far = () => ul.scrollHeight - ul.clientHeight - ul.scrollTop
  expect(far()).toBe(0)
  expect(button(host, 'Down')).toBeUndefined()
  ul.scrollTop = 40
  await sleep(100)
  push('a'); push('b')
  await sleep(100)
  expect(ul.scrollTop).toBe(40)
  await userEvent.click(button(host, 'Down'))
  await sleep(100)
  expect(far()).toBe(0)
  push('c')
  await sleep(100)
  expect(far()).toBe(0)
  expect(button(host, 'Down')).toBeUndefined()
})
