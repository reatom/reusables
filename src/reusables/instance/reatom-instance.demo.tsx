import { action, atom, reatomBoolean, reatomEnum, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import { reatomInstance } from './reatom-instance'

interface Socket {
  id: number
  room: string
}

export default defineDemo({
  hint: 'Change the room, then close the chat, and look at the sockets.',
  usage: `const room = atom('general', 'room')

const socket = reatomInstance(
  () => new WebSocket(\`wss://example.com/\${room()}\`),
  (socket) => socket.close(),
  'socket',
)`,
  setup: () => {
    // The server is fake: it only keeps the list of its sockets.
    const sockets = atom<Array<Socket & { open: boolean }>>(
      [],
      'server.sockets',
    )
    const connect = action((room: string): Socket => {
      const socket = { id: sockets().length + 1, room }
      sockets.set((list) => [...list, { ...socket, open: true }])
      return socket
    }, 'server.connect')
    const disconnect = action((socket: Socket) => {
      sockets.set((list) =>
        list.map((item) =>
          item.id === socket.id ? { ...item, open: false } : item,
        ),
      )
    }, 'server.disconnect')

    const room = reatomEnum(['general', 'random'], 'room')
    const chatOpen = reatomBoolean(true, 'chatOpen')
    const socket = reatomInstance(() => connect(room()), disconnect, 'socket')

    // Only this component reads the socket, so the socket lives as long as it.
    const Chat = reatomComponent(
      () => (
        <output>
          socket #{socket().id}: {socket().room}
        </output>
      ),
      'Chat',
    )

    const ChatSwitch = reatomComponent(
      () => (
        <label className="demo-row">
          <input
            type="checkbox"
            role="switch"
            checked={chatOpen()}
            onChange={wrap((event) =>
              chatOpen.set(event.currentTarget.checked),
            )}
          />
          Chat
        </label>
      ),
      'ChatSwitch',
    )

    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <div className="demo-row">
            <ChatSwitch />
            {chatOpen() ? <Chat /> : <output>no socket</output>}
          </div>
          <div className="demo-row" role="group" aria-label="Room">
            {Object.values(room.enum).map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={room() === name}
                data-primary={room() === name || undefined}
                onClick={wrap(() => room.set(name))}
              >
                {name}
              </button>
            ))}
          </div>
          <span className="demo-note">Server</span>
          <ul className="demo-list" aria-label="Sockets on the server">
            {sockets()
              .slice(-3)
              .map(({ id, room, open }) => (
                <li key={id}>
                  #{id} {room}: {open ? <b>open</b> : 'closed'}
                </li>
              ))}
          </ul>
        </div>
      ),
      'InstanceView',
    )

    const Row = reatomComponent(
      () => (
        <div className="demo-row">
          <ChatSwitch />
          {chatOpen() ? <Chat /> : <output>no socket</output>}
        </div>
      ),
      'InstanceRow',
    )

    return {
      View,
      Row,
      trace: [room, socket, connect, disconnect],
      source: [{ text: 'const instance = create()', target: socket }],
    }
  },
})
